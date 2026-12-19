/**
 * Shared Axios client attaching bearer tokens and normalizing API and payment gateway failures into ApiError.
 */
import axios from 'axios';

export class ApiError extends Error {
  status?: number;
  failureReason?: string;
  reservationCode?: string;
  reservationStatus?: string;

  constructor(
    message: string,
    status?: number,
    extra?: { failureReason?: string; reservationCode?: string; reservationStatus?: string }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.failureReason = extra?.failureReason;
    this.reservationCode = extra?.reservationCode;
    this.reservationStatus = extra?.reservationStatus;
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('jetly_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status as number | undefined;
    const data = error.response?.data;
    const message =
      data?.message ||
      data?.title ||
      error.message ||
      'An unexpected error occurred.';
    return Promise.reject(
      new ApiError(message, status, {
        failureReason: data?.failureReason,
        reservationCode: data?.reservationCode,
        reservationStatus: data?.status,
      })
    );
  }
);

export default api;
