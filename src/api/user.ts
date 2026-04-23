import { post, get, put } from './index';

// 用户登录
export const login = (username: string, password: string) => {
  return post('/user/login', { username, password });
}

// 用户注册
export const register = (userData: {
  username: string;
  password: string;
  nickname: string;
  phone: string;
}) => {
  return post('/user/register', userData);
}

// 获取用户信息
export const getUserInfo = () => {
  return get('/user/info');
}

// 更新用户信息
export const updateUserInfo = (
  id: string,
  userData: {
  nickname?: string;
  phone?: string;
}) => {
  return put(`/user/update/${id}`, userData);
}

// 用户退出
export const logout = () => {
  return post('/user/logout');
}
