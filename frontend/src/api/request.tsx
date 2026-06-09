import { notification } from 'antd';
import _ from 'lodash';
import type { AxiosError, AxiosResponse } from 'axios';
import axios from 'axios';

import { goLogin } from '@/utils/sso';
import { message } from '@/components/StaticAnt';

import { EECode, ECode, getErrorText } from './errorCode';

/**
 * @param response
 * @returns
 */
export function successHandler(response: AxiosResponse<any>) {
  return response.data;
}

function errorHandler(error: AxiosError) {
  const errMsgFromServer = _.get(error, 'response.data.detail.message');
  const errCode = _.get(error, 'response.data.detail.code');

  // 特殊错误 code 不需要全局报错 需要在业务中自行处理
  if (Object.values(EECode).includes(errCode as any)) {
    return Promise.reject(_.get(error, 'response.data.detail'));
  }

  const errorText = (errCode && getErrorText(errCode)) || errMsgFromServer;
  if (errorText) {
    message.error(errorText);
  }

  return Promise.reject(error);
}

const authorizationBearerFailed = (error: any) => {
  // 401一秒后跳转到登录页
  if (error?.response?.status === 401 && !import.meta.env.DEV) {
    goLogin();
  }
  // 特殊状态码 没有具体code
  if (error?.response?.status === 422) {
    message.error('数据格式错误');
  }

  return Promise.reject(error);
};

const requestConfig = {
  timeout: 2 * 60 * 1000,
  baseURL: '/api',
};

const request = axios.create(requestConfig);
export const plainRequest = axios.create(requestConfig);

/**
 * 当前所在的端：运营端(operator) / 标注端(supplier)。
 * 通过 X-App 请求头告知后端，使两个端使用各自独立的登录会话。
 */
export function getCurrentApp(): '' | 'operator' | 'supplier' | 'inspector' {
  const params = new URLSearchParams(window.location.search);
  // 运营端打开的审核页（inlet=operator）使用运营端会话
  if (params.get('inlet') === 'operator') return 'operator';
  // 质检员打开的审核页（inlet=inspector）使用质检员会话
  if (params.get('inlet') === 'inspector') return 'inspector';
  const path = window.location.pathname;
  if (path.startsWith('/operator')) return 'operator';
  if (path.startsWith('/supplier')) {
    // 同一标注平台上，按当前标签页登录时记录的角色区分 标注员/质检员
    if (sessionStorage.getItem('app') === 'inspector') return 'inspector';
    return 'supplier';
  }
  const app = params.get('app');
  if (app === 'operator' || app === 'supplier' || app === 'inspector') return app;
  return '';
}

const attachAppHeader = (config: any) => {
  const app = getCurrentApp();
  if (app) {
    config.headers = config.headers || {};
    config.headers['X-App'] = app;
  }
  return config;
};

request.interceptors.request.use(attachAppHeader);
plainRequest.interceptors.request.use(attachAppHeader);

request.interceptors.response.use(successHandler, errorHandler);
request.interceptors.response.use(undefined, authorizationBearerFailed);
plainRequest.interceptors.response.use(undefined, errorHandler);
plainRequest.interceptors.response.use(undefined, authorizationBearerFailed);

export default request;
