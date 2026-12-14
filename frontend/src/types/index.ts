export interface UserInfo {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roles: string[];
  skyMiles?: number | null;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserInfo;
}

export interface RegisterRequest {
  userId: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  sex: 'Male' | 'Female' | 'Other';
  age: number;
  preferredCardNumber: string;
}

export interface CustomerProfile {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  sex: string;
  age: number;
  preferredCardNumber: string;
  skyMiles: number;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  sex: string;
  age: number;
  preferredCardNumber: string;
}

export interface City {
  cityId: number;
  cityName: string;
  region: string;
  country: string;
  timeZone: string;
  latitude: number;
  longitude: number;
}

export interface NearestCitySuggestion {
  city: City;
  distanceMiles: number;
  distanceKm: number;
}

export interface CityResolutionResult {
  query: string;
  status: 'Resolved' | 'Ambiguous' | 'NotServed';
  matchedCity?: City | null;
  ambiguousCandidates: City[];
  nearestCities: NearestCitySuggestion[];
  knownCoordinates: boolean;
}

export interface CabinClass {
  cabinClassId: number;
  code: string;
  name: string;
}

export interface SmokingOption {
  smokingOptionId: number;
  code: string;
  name: string;
}

export interface PassengerType {
  passengerTypeId: number;
  code: string;
  name: string;
  fareMultiplier: number;
}

export interface PricingRule {
  ruleId: number;
  minDaysBefore: number;
  maxDaysBefore: number;
  priceMultiplier: number;
}

export interface CancellationPolicy {
  policyId: number;
  minDaysBefore: number;
  maxDaysBefore: number;
  refundPercent: number;
  description?: string | null;
}

export interface AirlinePolicy {
  policyKey: string;
  policyValue: string;
  description?: string | null;
}

export interface Promotion {
  promotionId: number;
  description: string;
  discountPercent: number;
  startDate: string;
  endDate: string;
}

export interface ReferenceData {
  cabinClasses: CabinClass[];
  smokingOptions: SmokingOption[];
  passengerTypes: PassengerType[];
  pricingRules: PricingRule[];
  cancellationPolicies: CancellationPolicy[];
  airlinePolicies: AirlinePolicy[];
}

export interface PassengerCount {
  passengerTypeId: number;
  quantity: number;
}

export interface FlightSearchRequest {
  originCityId: number;
  destinationCityId: number;
  cabinClassId: number;
  smokingOptionId: number;
  tripType: 'OneWay' | 'RoundTrip';
  departureDate: string;
  departureDateEnd?: string | null;
  returnDate?: string | null;
  returnDateEnd?: string | null;
  passengers: PassengerCount[];
}

export interface FlightLegOption {
  inventoryId: number;
  scheduleId: number;
  flightNumber: string;
  flightDate: string;
  originCityName: string;
  originRegion: string;
  originTimeZone: string;
  destinationCityName: string;
  destinationRegion: string;
  destinationTimeZone: string;
  scheduledDepartureUtc: string;
  scheduledArrivalUtc: string;
  originLocalDeparture: string;
  destinationLocalArrival: string;
  currentDepartureUtc?: string | null;
  currentArrivalUtc?: string | null;
  originLocalCurrentDeparture?: string | null;
  destinationLocalCurrentArrival?: string | null;
  hasLastMinuteChange: boolean;
  durationMinutes: number;
  distanceMiles: number;
  status: string;
  cabinClassCode: string;
  cabinClassName: string;
  smokingOptionCode: string;
  smokingOptionName: string;
  availableSeats: number;
  baseFare: number;
  computedFare: number;
}

export interface ItineraryOption {
  itineraryKey: string;
  isTransfer: boolean;
  stopoverCities: string[];
  totalDurationMinutes: number;
  totalDistanceMiles: number;
  minAvailableSeats: number;
  totalFare: number;
  canBlock: boolean;
  confirmByDate?: string | null;
  legs: FlightLegOption[];
}

export interface FlightSearchResponse {
  hasDirectOnward: boolean;
  hasDirectReturn: boolean;
  blockCutoffDays: number;
  maxAdvanceBookingDays: number;
  onwardOptions: ItineraryOption[];
  returnOptions: ItineraryOption[];
  cancellationPolicies: CancellationPolicy[];
  activePromotions: Promotion[];
}

export interface FlightQuoteResponse {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
  totalPassengers: number;
  estimatedSkyMiles: number;
  canBlock: boolean;
  confirmByDate?: string | null;
  blockRestrictionReason?: string | null;
  cancellationPolicies: CancellationPolicy[];
}

export interface SeatTier {
  inventoryId: number;
  cabinClassId: number;
  cabinClassCode: string;
  cabinClassName: string;
  smokingOptionId: number;
  smokingOptionCode: string;
  smokingOptionName: string;
  totalSeats: number;
  availableSeats: number;
  baseFare: number;
}

export interface FlightLookup {
  scheduleId: number;
  flightNumber: string;
  isOperational: boolean;
  flightDate: string;
  originCity: string;
  destinationCity: string;
  originTimeZone: string;
  destinationTimeZone: string;
  distanceMiles: number;
  scheduledDepartureUtc: string;
  scheduledArrivalUtc: string;
  originLocalDeparture: string;
  destinationLocalArrival: string;
  currentDepartureUtc?: string | null;
  currentArrivalUtc?: string | null;
  originLocalCurrentDeparture?: string | null;
  destinationLocalCurrentArrival?: string | null;
  hasLastMinuteChange: boolean;
  durationMinutes: number;
  status: string;
  seatTiers: SeatTier[];
}

export interface ReservationLegDetail {
  legId: number;
  inventoryId: number;
  scheduleId: number;
  legOrder: number;
  direction: string;
  flightNumber: string;
  flightDate: string;
  originCity: string;
  destinationCity: string;
  scheduledDepartureUtc: string;
  scheduledArrivalUtc: string;
  originLocalDeparture: string;
  destinationLocalArrival: string;
  currentDepartureUtc?: string | null;
  currentArrivalUtc?: string | null;
  originLocalCurrentDeparture?: string | null;
  destinationLocalCurrentArrival?: string | null;
  hasLastMinuteChange: boolean;
  flightStatus: string;
  cabinClassCode: string;
  cabinClassName: string;
  smokingOptionCode: string;
  smokingOptionName: string;
  distanceMiles: number;
  fareAmount: number;
}

export interface ReservationPassengerBreakdown {
  passengerTypeId: number;
  code: string;
  name: string;
  quantity: number;
}

export interface PaymentCardInput {
  cardholderName: string;
  cardNumber: string;
  cardExpiry: string;
  cvv: string;
}

export interface PaymentItem {
  paymentId: number;
  paymentType: 'Charge' | 'Refund';
  status: 'Pending' | 'Succeeded' | 'Failed' | 'Refunded' | 'PartiallyRefunded';
  amount: number;
  cardLast4: string;
  cardBrand?: string | null;
  cardExpiry?: string | null;
  idempotencyKey?: string | null;
  gatewayTransactionId?: string | null;
  failureReason?: string | null;
  parentPaymentId?: number | null;
  processedByUserId?: string | null;
  paymentDate: string;
}

export interface ReservationDetail {
  reservationId: number;
  userId: string;
  customerName: string;
  customerEmail: string;
  promotionId?: number | null;
  promotionDescription?: string | null;
  promotionDiscountPercent?: number | null;
  blockingNumber?: string | null;
  confirmationNumber?: string | null;
  cancellationNumber?: string | null;
  ticketNumber?: string | null;
  status: 'Blocked' | 'Confirmed' | 'Cancelled' | 'Expired';
  tripType: 'OneWay' | 'RoundTrip';
  bookingDate: string;
  confirmByDate?: string | null;
  holdExpiresAtUtc?: string | null;
  reminderSentAt?: string | null;
  totalAmount: number;
  refundAmount?: number | null;
  processedByUserId?: string | null;
  hasAnyLastMinuteChange: boolean;
  priceDifferencePaidOrRefunded?: number | null;
  skyMilesChanged?: number | null;
  passengers: ReservationPassengerBreakdown[];
  legs: ReservationLegDetail[];
  payments: PaymentItem[];
}

export interface CancelPreview {
  reservation: ReservationDetail;
  daysBeforeDeparture: number;
  refundPercent: number;
  refundAmount: number;
  skyMilesToDeduct: number;
  cancellationPolicies: CancellationPolicy[];
}

export interface RouteAdmin {
  routeId: number;
  originCityId: number;
  originCityName: string;
  destinationCityId: number;
  destinationCityName: string;
  distanceMiles: number;
}

export interface FlightAdmin {
  flightId: number;
  routeId: number;
  flightNumber: string;
  isOperational: boolean;
  originCityName: string;
  destinationCityName: string;
  distanceMiles: number;
}

export interface ScheduleAdmin {
  scheduleId: number;
  flightId: number;
  flightNumber: string;
  routeLabel: string;
  flightDate: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  currentDeparture?: string | null;
  currentArrival?: string | null;
  status: string;
  totalAvailableSeats: number;
}

export interface AdminUser {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roles: string[];
  skyMiles?: number | null;
  address?: string | null;
}

export interface RouteVolume {
  routeLabel: string;
  passengerCount: number;
  revenue: number;
}

export interface AdminDashboard {
  totalFlightsToday: number;
  totalScheduledFlights: number;
  activeBookingsCount: number;
  blockedBookingsCount: number;
  confirmedBookingsCount: number;
  totalRevenue: number;
  revenueLast24Hours: number;
  onTimePercentage: number;
  onTimeFlightsCount: number;
  delayedOrCancelledCount: number;
  seatUtilizationPercentage: number;
  passengerVolumeByRoute: RouteVolume[];
  recentSchedules: ScheduleAdmin[];
}

export interface LifecycleJobResult {
  remindersSent: number;
  autoCancelled: number;
  executedAtUtc: string;
}

export interface SchedulePassenger {
  reservationId: number;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  bookingCode: string;
  blockingNumber?: string | null;
  confirmationNumber?: string | null;
  ticketNumber?: string | null;
  reservationStatus: string;
  tripType: string;
  direction: string;
  cabinClassName: string;
  smokingOptionName: string;
  passengerBreakdown: string;
  totalPassengers: number;
  legFareAmount: number;
  totalAmount: number;
  paymentStatus: string;
  totalPaid: number;
  cardLast4?: string | null;
  bookingDate: string;
}

export interface SchedulePassengersResponse {
  scheduleId: number;
  flightNumber: string;
  routeLabel: string;
  flightDate: string;
  scheduledDeparture: string;
  scheduledArrival: string;
  currentDeparture?: string | null;
  currentArrival?: string | null;
  status: string;
  totalBookedPassengers: number;
  totalAvailableSeats: number;
  totalCapacitySeats: number;
  passengers: SchedulePassenger[];
}
