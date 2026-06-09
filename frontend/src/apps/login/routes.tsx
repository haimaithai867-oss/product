import Login from './pages/login';

export default [
  {
    path: '/',
    element: <Login />,
    // 此ID可以用于在路由中获取loader中的数据
    id: 'root',
    handle: {
      crumb: () => {
        return '数据标注平台';
      },
    },
  },
  {
    path: '/login',
    element: <Login />,
    // 此ID可以用于在路由中获取loader中的数据
    id: 'login',
    handle: {
      crumb: () => {
        return '数据标注平台';
      },
    },
  },
];
