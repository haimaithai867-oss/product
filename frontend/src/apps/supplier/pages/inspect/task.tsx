import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Popconfirm, Space, Table, Tag } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';

import { message } from '@/components/StaticAnt';
import { getInspectTaskUsers, submitInspectData, type IInspectUser } from '../../services/task';

export default function InspectTask() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['inspect-task-users', id],
    queryFn: () => getInspectTaskUsers({ task_id: id!, page: 1, page_size: 200 }),
    enabled: !!id,
  });

  const list = data?.list || [];

  const { mutateAsync: submit, isPending, variables } = useMutation({
    mutationFn: (userId: string) => submitInspectData({ task_id: id!, user_id: [userId] }),
    onSuccess: () => {
      message.success('该标注员质检数据已提交');
      queryClient.invalidateQueries({ queryKey: ['inspect-task-users'] });
    },
  });

  const pendingOf = (r: IInspectUser) =>
    r.pending_inspect ?? Math.max((r.completed ?? 0) - (r.discarded ?? 0) - (r.passed ?? 0), 0);

  return (
    <div className="p-8 min-h-screen bg-white">
      <div className="flex items-center mb-4">
        <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/inspect')}>
          返回
        </Button>
        <h2 className="text-lg font-semibold ml-2 mb-0">标注员列表</h2>
      </div>
      <Table<IInspectUser>
        rowKey={(r) => r.label_user.user_id}
        loading={isLoading}
        dataSource={list}
        pagination={false}
        columns={[
          { title: '用户名', render: (_: unknown, r: IInspectUser) => r.label_user.username },
          { title: '答题数', dataIndex: 'completed', width: 110 },
          {
            title: '待质检数',
            width: 110,
            render: (_: unknown, r: IInspectUser) => pendingOf(r),
          },
          { title: '打回数', dataIndex: 'discarded', width: 110 },
          {
            title: '操作',
            width: 220,
            render: (_: unknown, r: IInspectUser) => {
              const uid = r.label_user.user_id;
              const pending = pendingOf(r);
              return (
                <Space size="middle">
                  <a
                    className="text-primary"
                    onClick={() =>
                      window.open(
                        `/supplier/review_task/${id}?user_id=${uid}&inlet=inspector`,
                        '_blank',
                      )
                    }
                  >
                    {r.submitted ? '查看' : '查看 / 打回'}
                  </a>
                  {r.submitted ? (
                    <Tag color="success" bordered={false} className="!font-medium">
                      已提交
                    </Tag>
                  ) : (
                    <Popconfirm
                      title="确认提交该标注员的质检数据？"
                      description={
                        pending > 0
                          ? `还有 ${pending} 条待质检，提交后将无法再修改其质检结果。`
                          : '提交后将无法再修改其质检结果。'
                      }
                      okText="确认提交"
                      cancelText="取消"
                      onConfirm={() => submit(uid)}
                    >
                      <Button type="primary" size="small" loading={isPending && variables === uid}>
                        提交数据
                      </Button>
                    </Popconfirm>
                  )}
                </Space>
              );
            },
          },
        ]}
      />
    </div>
  );
}
