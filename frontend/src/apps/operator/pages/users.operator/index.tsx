import type { TablePaginationConfig } from 'antd';
import { Dropdown, Segmented, Table, Tag } from 'antd';
import { DownOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { ProFormInstance } from '@ant-design/pro-components';
import { ProForm, ProFormText } from '@ant-design/pro-components';
import { useRef } from 'react';
import useUrlState from '@ahooksjs/use-url-state';
import { useMutation, useQuery } from '@tanstack/react-query';

import { message } from '@/components/StaticAnt';

import Invite from './Invite';
import { operatorTeamKey } from '../../constant/query-key-factories';
import CustomPageContainer from '../../layouts/CustomPageContainer';
import { EUserRole, getUserList, IUserInfo, updateUser } from '@/api/user';
import { useRouteLoaderData } from 'react-router-dom';

const roleLabel: Record<string, string> = {
  [EUserRole.admin]: '管理员/运营',
  [EUserRole.inspector]: '质检员',
  [EUserRole.user]: '标注员',
};
const roleColor: Record<string, string> = {
  [EUserRole.admin]: 'blue',
  [EUserRole.inspector]: 'orange',
  [EUserRole.user]: 'default',
};

export default function AccountRoleManage() {
  const [state, setState] = useUrlState({ page: 1, page_size: 10, name: undefined, role: EUserRole.admin });
  const formRef = useRef<ProFormInstance>();
  const userInfo = useRouteLoaderData('root') as IUserInfo;

  const { data, isFetching, refetch } = useQuery({
    queryKey: operatorTeamKey.list(state),
    queryFn: async () => getUserList(state),
  });

  const { mutateAsync } = useMutation({
    mutationFn: updateUser,
    onSuccess: () => {
      refetch?.();
    },
  });

  const setRole = async (user: IUserInfo, role: EUserRole) => {
    try {
      await mutateAsync({ user_id: user.user_id, role });
      message.success('角色已更新');
    } catch (e) {
      /* 全局已提示错误 */
    }
  };

  const columns: ColumnsType<IUserInfo> = [
    {
      title: '用户名',
      dataIndex: 'name',
      render: (text) => text || '-',
    },
    {
      title: '当前角色',
      dataIndex: 'role',
      width: 160,
      render: (role: EUserRole) => <Tag color={roleColor[role]}>{roleLabel[role] || role}</Tag>,
    },
    {
      title: '设置角色',
      key: 'action',
      width: 160,
      render: (_, record) => {
        const disabled = record.user_id === userInfo.user_id;
        return (
          <Dropdown
            disabled={disabled}
            menu={{
              items: [
                { key: EUserRole.admin, label: '设为 管理员/运营' },
                { key: EUserRole.inspector, label: '设为 质检员' },
                { key: EUserRole.user, label: '设为 标注员' },
              ],
              onClick: ({ key }) => setRole(record, key as EUserRole),
            }}
          >
            <a className={disabled ? 'text-tertiary cursor-not-allowed' : 'text-primary'}>
              修改角色 <DownOutlined />
            </a>
          </Dropdown>
        );
      },
    },
  ];

  const onChange = (pagination: TablePaginationConfig) => {
    setState({ page: pagination.current, page_size: pagination.pageSize });
  };

  return (
    <CustomPageContainer title="账号角色管理">
      <div className="mb-4">
        <Segmented
          value={state.role}
          onChange={(v) => setState({ role: v, page: undefined, page_size: undefined })}
          options={[
            { label: '管理员/运营', value: EUserRole.admin },
            { label: '质检员', value: EUserRole.inspector },
            { label: '标注员', value: EUserRole.user },
          ]}
        />
      </div>
      <div className="flex justify-between mb-4">
        <ProForm
          layout="inline"
          autoFocusFirstInput={false}
          formRef={formRef}
          onFinish={async (values) => {
            setState({ name: values.name || undefined, page: undefined, page_size: undefined });
            return true;
          }}
          submitter={{
            searchConfig: {
              submitText: '搜索',
            },
            render: (props, defaultDoms) => {
              return [defaultDoms?.[1]];
            },
          }}
        >
          <ProFormText
            name="name"
            placeholder="请输入用户名"
            fieldProps={{
              onPressEnter: () => {
                formRef.current?.submit();
              },
            }}
          />
        </ProForm>
        <Invite mutateAsync={mutateAsync} />
      </div>
      <Table
        rowKey="user_id"
        loading={isFetching}
        columns={columns}
        dataSource={data?.list || []}
        pagination={{
          total: data?.total,
          defaultCurrent: Number(state.page),
          defaultPageSize: Number(state.page_size),
          showTotal: (total: number) => `共 ${total} 条`,
          showSizeChanger: true,
          showQuickJumper: true,
        }}
        onChange={onChange}
      />
    </CustomPageContainer>
  );
}
