import { Navigate, useRouteLoaderData } from 'react-router-dom';

import { EUserRole, type IUserInfo } from '@/api/user';

/** 标注平台落地页：质检员进入质检列表，标注员进入我的任务 */
export default function RoleLanding() {
  const userInfo = useRouteLoaderData('root') as IUserInfo | undefined;
  if (userInfo?.role === EUserRole.inspector) {
    return <Navigate to="/inspect" replace />;
  }
  return <Navigate to="/task" replace />;
}
