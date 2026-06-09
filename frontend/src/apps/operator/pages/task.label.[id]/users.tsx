import { Button, Tag, type FormInstance } from 'antd';
import { useParams, useRevalidator, useSearchParams } from 'react-router-dom';
import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnsType, TableProps } from 'antd/es/table';

import type { FancyInputParams } from '@/components/FancyInput/types';
import { message, modal } from '@/components/StaticAnt';

import type { QueryBlockProps } from '../../components/QueryBlock';
import QueryBlock from '../../components/QueryBlock';
import Help from '@/components/Help';
import { labelerKey } from '../../constant/query-key-factories';
import type { GroupDataByUser, LabelTaskStatisticsBody } from '../../services/task';
import { getLabelTaskUserStatistics, rejectLabelTask, submitAcceptData } from '../../services/task';
import QuickCreate from './QuickCreate';
import useLang from '@/hooks/useLang';

const queryFormTemplate: FancyInputParams[] = [
  {
    field: 'username',
    key: 'username',
    type: 'string',
    antProps: {
      className: '!w-[220px]',
      placeholder: '用户名',
    },
  },
];

export default function LabelersTable() {
  const formRef = useRef<FormInstance>(null);
  const routeParams = useParams();
  const revalidator = useRevalidator();
  const [searchParams] = useSearchParams({ page: '1', page_size: '10', username: '' });
  const [selectedRecords, setSelectedRecords] = useState<GroupDataByUser[]>([]);
  const { setLang } = useLang();
  const [queryParams, setQueryParams] = useState<LabelTaskStatisticsBody>(
    Object.fromEntries(searchParams) as unknown as LabelTaskStatisticsBody,
  );
  const { data, isLoading, refetch } = useQuery({
    queryKey: labelerKey.list(queryParams),
    queryFn: async () => getLabelTaskUserStatistics({ ...queryParams, task_id: routeParams.id! }),
  });

  const handleSubmitAccept = (user_id: string, username?: string) => {
    modal.confirm({
      title: '提交验收数据',
      okText: '确认提交',
      cancelText: '取消',
      content: (
        <div>
          <p>
            确认提交标注员 <span className="font-semibold">{username}</span> 的验收数据？
          </p>
          <p className="text-secondary">提交后将无法再修改其验收结果（数据产出）。</p>
        </div>
      ),
      onOk: async () => {
        try {
          await submitAcceptData({ task_id: routeParams.id!, user_id: [user_id] });
          message.success('验收数据已提交');
          revalidator.revalidate();
          refetch();
        } catch (e) {
          console.error(e);
        }
      },
    });
  };

  const handleReject = async (user_ids?: string[]) => {
    modal.confirm({
      title: '打回重做',
      okText: '确认',
      cancelText: '取消',
      content: (
        <div>
          <p>
            已选 <span className="font-semibold">{(user_ids || selectedRecords).length}</span>{' '}
            个标注员，是否确定全部打回？ 打回后：原题标为未达标并回到题库供重新标注，同时给该标注员补发同等数量、未做过的新题。
          </p>
          <p className="text-secondary">打回的题目范围：除了已标为未达标的题目</p>
        </div>
      ),
      onOk: async () => {
        try {
          await rejectLabelTask({
            task_id: routeParams.id!,
            user_id: user_ids || selectedRecords.map((record) => record.label_user.user_id),
          });

          message.success('所选标注员的答题已打回');
          revalidator.revalidate();
          refetch();
        } catch (e) {
          console.error(e);
        }
      },
    });
  };

  const columns = [
    {
      title: '用户名',
      responsive: ['md', 'lg', 'xl', 'xxl'],
      render: (unused, record) => {
        return record?.label_user?.username;
      },
    },
    {
      title: '答题数',
      dataIndex: 'completed',
      key: 'completed',
      responsive: ['lg', 'xl', 'xxl'],
      width: 90,
    },
    {
      title: (
        <div>
          打回题数
          <Help>该标注员被打回（未达标）的题目数量</Help>
        </div>
      ),
      dataIndex: 'discarded',
      key: 'discarded',
      responsive: ['md', 'lg', 'xl', 'xxl'],
      width: 150,
      sorter: true,
      sortField: 'discarded',
      orderMap: {
        ascend: 'asc',
        descend: 'desc',
      },
    },
    {
      title: '打回率',
      responsive: ['lg', 'xl', 'xxl'],
      width: 100,
      render: (unused, record) => {
        return record?.completed ? `${((record?.discarded * 100) / record?.completed).toFixed(2)}%` : '-';
      },
    },
    {
      title: '操作',
      responsive: ['lg', 'xl', 'xxl'],
      width: 200,
      render: (text: string, record) => {
        if (!record?.completed || record.completed === 0) {
          return '-';
        }

        const accepted = !!record.accept_submitted;
        return (
          <div className="flex items-center">
            <a
              className="mr-3"
              onClick={() => {
                setLang('zh-CN');
                window.open(
                  `/supplier/review_task/${routeParams.id}?user_id=${record.label_user.user_id}&inlet=operator`,
                  '_blank',
                );
              }}
              key="detail"
              rel="noreferrer"
            >
              {accepted ? '查看' : '验收'}
            </a>
            {accepted ? (
              <Tag color="success" bordered={false} className="!font-medium">
                已验收提交
              </Tag>
            ) : (
              <a
                className="text-primary"
                onClick={() => handleSubmitAccept(record.label_user.user_id, record.label_user.username)}
              >
                验收提交
              </a>
            )}
          </div>
        );
      },
    },
  ] as ColumnsType<GroupDataByUser>;

  const handleSearch: QueryBlockProps<any>['onSearch'] = (params) => {
    setQueryParams(params as unknown as LabelTaskStatisticsBody);
  };

  const formProps = {
    template: queryFormTemplate,
    searchText: '搜索',
    ref: formRef,
    initialParams: {},
  };

  const tableProps: TableProps<GroupDataByUser> = {
    columns,
    rowSelection: {
      selections: true,
      selectedRowKeys: selectedRecords.map((record) => record.label_user.user_id),
      type: 'checkbox',
      onChange: (selectedRowKeys, selectedRows) => {
        setSelectedRecords(selectedRows);
      },
    },
    footer: () => (
      <div className="flex">
        <Button type="link" className="!px-0" disabled={selectedRecords.length === 0} onClick={() => handleReject()}>
          打回重做
        </Button>
        <QuickCreate
          list={selectedRecords}
          trigger={
            <Button className="!px-0 ml-4" disabled={selectedRecords.length === 0} type="link">
              以此新建任务
            </Button>
          }
        />
        <Help className="ml-1">筛选标注结果快捷新建任务</Help>
      </div>
    ),
    dataSource: data?.list,
    rowKey: (record) => record.label_user.user_id,
    loading: isLoading,
    pagination: {
      total: data?.total,
      showTotal: (total: number) => `共 ${total} 条`,
      showSizeChanger: true,
      showQuickJumper: true,
    },
  };

  return (
    <QueryBlock
      formProps={formProps}
      tableProps={tableProps}
      onSearch={handleSearch}
      emptyDescription="没有找到相关内容"
    />
  );
}
