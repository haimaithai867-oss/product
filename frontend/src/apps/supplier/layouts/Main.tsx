import type { MenuDataItem } from '@ant-design/pro-components';
import { ProLayout, PageContainer } from '@ant-design/pro-components';
import { Outlet, useNavigate, useLocation, useRouteLoaderData } from 'react-router-dom';
import { ProfileOutlined, MoreOutlined, ImportOutlined } from '@ant-design/icons';
import { Avatar, Button, Dropdown, MenuProps, Popover } from 'antd';
import { useEffect, useState, type ReactNode } from 'react';

import { EUserRole, IUserInfo, logout } from '@/api/user';
import { getCurrentApp } from '@/api/request';
import { goLogin } from '@/utils/sso';
import { useTaskParams } from '@/apps/supplier/hooks/useTaskParams';
import ErrorBoundary from '@/components/ErrorBoundary';

import logo from '../assets/logo.svg';
import { FormattedMessage } from 'react-intl';
import IconFont from '@/components/IconFont';
import clsx from 'clsx';
import './index.css';

export default () => {
  const location = useLocation();
  const navigate = useNavigate();
  const userInfo = useRouteLoaderData('root') as IUserInfo;
  const { isPreview } = useTaskParams();
  const [collapse, setCollapse] = useState(false);

  // 导航菜单，不从 routes 文件读取，单独在此定义
  const isInspector = userInfo?.role === EUserRole.inspector;

  // 角色与当前标签页会话标记不一致时（如标注员被提升为质检员后未重新登录）：
  // 纠正标记并重载，使其改用对应角色的独立会话 cookie（必要时会被引导重新登录）。
  // 审核页（带 inlet）用 inlet 决定会话，跳过纠正，避免死循环。
  useEffect(() => {
    if (!userInfo) return;
    if (new URLSearchParams(window.location.search).get('inlet')) return;
    const expected = userInfo.role === EUserRole.inspector ? 'inspector' : 'supplier';
    if (getCurrentApp() !== expected) {
      sessionStorage.setItem('app', expected);
      window.location.reload();
    }
  }, [userInfo]);
  const route = isInspector
    ? {
        path: '/',
        children: [
          {
            path: '/inspect',
            name: '质检任务',
            icon: <ProfileOutlined />,
          },
        ],
      }
    : {
        path: '/',
        children: [
          {
            path: '/task',
            name: <FormattedMessage id="task.menu.name" />,
            icon: <ProfileOutlined />,
            children: [
              {
                path: '/task',
              },
            ],
          },
        ],
      };

  const onLogout = async () => {
    await logout();
    goLogin();
  };

  const items: MenuProps['items'] = [
    {
      key: 'quit',
      icon: <IconFont className="!text-base" type="icon-tuichu" />,
      label: (
        <a onClick={onLogout}>
          <FormattedMessage id={'common.quit'} />
        </a>
      ),
    },
  ];

  const name = userInfo?.name;
  return (
    <ProLayout
      className="layout-wrapper"
      logo={logo}
      title={<span className="ml-2 text-base font-semibold text-color">数据标注平台</span>}
      pageTitleRender={() => ''}
      defaultCollapsed={true}
      breakpoint={false}
      collapsed={collapse}
      onCollapse={setCollapse}
      token={{
        pageContainer: {
          paddingBlockPageContainerContent: 0,
          paddingInlinePageContainerContent: 0,
        },
        sider: {
          colorMenuBackground: '#fff',
          colorTextMenu: 'var(--color-text-base)',
          colorTextMenuActive: 'var(--color-text-base)',
          colorTextMenuItemHover: 'var(--color-text-base)',
          colorTextMenuSelected: 'var(--color-text-base)',
        },
      }}
      headerTitleRender={() => <span>33</span>}
      route={!isPreview ? route : []}
      suppressSiderWhenMenuEmpty={true}
      // @ts-ignore
      ErrorBoundary={ErrorBoundary}
      location={location}
      avatarProps={{
        render: () => (
          // @ts-ignore
          <Dropdown placement="leftTop" menu={{ items }}>
            <div className={clsx('flex items-center gap-x-1 cursor-pointer', !collapse && 'ml-4')}>
              <Avatar className="bg-primary">{name[0]}</Avatar>
              {!collapse && <span className="text-color">{name}</span>}
            </div>
          </Dropdown>
        ),
      }}
      actionsRender={() => [
        <span key="1" className="text-color" onClick={() => setCollapse(!collapse)}>
          {collapse ? <IconFont type="icon-zhankai" /> : <IconFont type="icon-shouqi" />}
        </span>,
      ]}
      onMenuHeaderClick={() => {
        window.location.href = '/supplier';
      }}
      menuItemRender={(item: MenuDataItem, dom: ReactNode) => (
        <span
          onClick={() => {
            navigate(item.path || '/');
          }}
        >
          {dom}
        </span>
      )}
    >
      <PageContainer
        header={{
          breadcrumb: {},
          title: null,
        }}
      >
        <div className="min-h-screen bg-white">
          <Outlet />
        </div>
      </PageContainer>
    </ProLayout>
  );
};
