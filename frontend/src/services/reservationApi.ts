import api from './api';
import { CancelPreview, PassengerCount, ReservationDetail } from '../types';

export interface CreateReservationPayload {
  tripType: 'OneWay' | 'RoundTrip';
  onwardInventoryIds: number[];
  returnInventoryIds: number[];
  passengers: PassengerCount[];
  promotionId?: number | null;
  cardNumber?: string | null;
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
  confirmTicket: async (blockingNumber: string, cardNumber?: string): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/confirm', {
      blockingNumber,
      cardNumber: cardNumber || null,
    });
    return data;
  },
  rescheduleTicket: async (payload: {
    confirmationNumber: string;
    newOnwardInventoryIds: number[];
    newReturnInventoryIds: number[];
    cardNumber?: string;
  }): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/reschedule', payload);
    return data;
  },
  getCancelPreview: async (code: string): Promise<CancelPreview> => {
    const { data } = await api.get<CancelPreview>('/reservations/cancel-preview', { params: { code } });
    return data;
  },
  cancelTicket: async (reservationCode: string, cardNumber?: string): Promise<ReservationDetail> => {
    const { data } = await api.post<ReservationDetail>('/reservations/cancel', {
      reservationCode,
      cardNumber: cardNumber || null,
    });
    return data;
  },
};
