/**
 * API wrappers for login, customer registration, and current session lookup.
 */
import api from './api';
import { AuthResponse, RegisterRequest, UserInfo } from '../types';

export const authApi = {
  login: async (userIdOrEmail: string, password: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', { userIdOrEmail, password });
    return data;
  },
  register: async (payload: RegisterRequest): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  me: async (): Promise<UserInfo> => {
    const { data } = await api.get<UserInfo>('/auth/me');
    return data;
  },
};
