/**
 * API wrappers for reading and updating the authenticated customer's profile.
 */
import api from './api';
import { CustomerProfile, UpdateProfileRequest } from '../types';

export const profileApi = {
  getProfile: async (): Promise<CustomerProfile> => {
    const { data } = await api.get<CustomerProfile>('/profile');
    return data;
  },
  updateProfile: async (payload: UpdateProfileRequest): Promise<CustomerProfile> => {
    const { data } = await api.put<CustomerProfile>('/profile', payload);
    return data;
  },
};
