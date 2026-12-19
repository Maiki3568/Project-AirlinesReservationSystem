/**
 * API wrappers for city resolution, flight availability search, fare quoting, lookup, and reference data.
 */
import api from './api';
import {
  City,
  CityResolutionResult,
  FlightLookup,
  FlightQuoteResponse,
  FlightSearchRequest,
  FlightSearchResponse,
  PassengerCount,
  Promotion,
  ReferenceData,
} from '../types';

export const flightApi = {
  getCities: async (): Promise<City[]> => {
    const { data } = await api.get<City[]>('/cities');
    return data;
  },
  resolveCity: async (query: string): Promise<CityResolutionResult> => {
    const { data } = await api.get<CityResolutionResult>('/cities/resolve', { params: { query } });
    return data;
  },
  getReferenceData: async (): Promise<ReferenceData> => {
    const { data } = await api.get<ReferenceData>('/policies/reference');
    return data;
  },
  getActivePromotions: async (): Promise<Promotion[]> => {
    const { data } = await api.get<Promotion[]>('/promotions/active');
    return data;
  },
  searchFlights: async (payload: FlightSearchRequest): Promise<FlightSearchResponse> => {
    const { data } = await api.post<FlightSearchResponse>('/flights/search', payload);
    return data;
  },
  quoteFlights: async (payload: {
    onwardInventoryIds: number[];
    returnInventoryIds: number[];
    passengers: PassengerCount[];
    promotionId?: number | null;
  }): Promise<FlightQuoteResponse> => {
    const { data } = await api.post<FlightQuoteResponse>('/flights/quote', payload);
    return data;
  },
  lookupFlight: async (flightNumber: string, flightDate: string): Promise<FlightLookup> => {
    const { data } = await api.get<FlightLookup>('/flights/lookup', {
      params: { flightNumber, flightDate },
    });
    return data;
  },
  getScheduleDetail: async (scheduleId: number): Promise<FlightLookup> => {
    const { data } = await api.get<FlightLookup>(`/flights/schedules/${scheduleId}`);
    return data;
  },
};
