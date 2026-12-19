/**
 * Session-scoped draft persistence allowing guests who select a flight to resume booking after login.
 */
import {
  City,
  FlightSearchResponse,
  ItineraryOption,
} from '../types';

export interface PendingBookingDraft {
  originQuery: string;
  destQuery: string;
  originCity: City | null;
  destCity: City | null;
  tripType: 'OneWay' | 'RoundTrip';
  useDateRange: boolean;
  departureDate: string;
  departureDateEnd: string;
  returnDate: string;
  returnDateEnd: string;
  cabinClassId: number;
  smokingOptionId: number;
  paxCounts: Record<number, number>;
  searchResult: FlightSearchResponse;
  selectedOnward: ItineraryOption;
  selectedReturn: ItineraryOption | null;
  selectedPromotionId: number | null;
  savedAt: number;
}

const STORAGE_KEY = 'jetly_pending_booking';
const MAX_AGE_MS = 30 * 60 * 1000;

export function savePendingBooking(draft: Omit<PendingBookingDraft, 'savedAt'>): void {
  try {
    const payload: PendingBookingDraft = {
      ...draft,
      savedAt: Date.now(),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
  }
}

export function readPendingBooking(): PendingBookingDraft | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingBookingDraft;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > MAX_AGE_MS ||
      !parsed.searchResult ||
      !parsed.selectedOnward
    ) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function clearPendingBooking(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
  }
}
