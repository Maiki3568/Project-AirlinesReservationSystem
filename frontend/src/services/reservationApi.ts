/**
 * API wrappers for customer hold creation, idempotent payment, rescheduling, cancellation, and status checks.
 */
import api from './api';
import { CancelPreview, PassengerCount, PaymentCardInput, ReservationDetail } from '../types';

export interface CreateReservationPayload {
  tripType: 'OneWay' | 'RoundTrip';
  onwardInventoryIds: number[];
  returnInventoryIds: number[];
  passengers: PassengerCount[];
  promotionId?: number | null;
  forCheckout?: boolean;
  idempotencyKey?: string | null;
  payment?: PaymentCardInput | null;
}

export const reservationApi = {
  getMyReservations: async (status?: string): Promise<ReservationDetail[]> => {
    const { data } = await api.get<ReservationDetail[]>('/reservations/my', {
      params: status ? { status } : {},
    });
    return data;
  },
  getStatusByCode: async (code: string): Promise<ReservationDetail> => {
    const { data } = await api.get<ReservationDetail>('/reservations/status', { params: { code } });
    return data;
  },
  blockTicket: async (payload: CreateReservationPayload): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/block', payload);
    return data;
  },
  buyTicket: async (payload: CreateReservationPayload): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/buy', payload);
    return data;
  },
  payTicket: async (payload: {
    reservationCode: string;
    idempotencyKey: string;
    payment: PaymentCardInput;
  }): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/pay', payload);
    return data;
  },
  confirmTicket: async (
    blockingNumber: string,
    payment: PaymentCardInput,
    idempotencyKey: string
  ): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/confirm', {
      blockingNumber,
      idempotencyKey,
      payment,
    });
    return data;
  },
  rescheduleTicket: async (payload: {
    confirmationNumber: string;
    newOnwardInventoryIds: number[];
    newReturnInventoryIds: number[];
    idempotencyKey?: string;
    payment?: PaymentCardInput | null;
  }): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/reschedule', payload);
    return data;
  },
  getCancelPreview: async (code: string): Promise<CancelPreview> => {
    const { data } = await api.get<CancelPreview>('/reservations/cancel-preview', { params: { code } });
    return data;
  },
  cancelTicket: async (reservationCode: string): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/cancel', {
      reservationCode,
    });
    return data;
  },
};
