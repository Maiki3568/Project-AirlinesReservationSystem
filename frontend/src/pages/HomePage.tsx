/**
 * Landing page presenting quick flight status lookup, guest/member entry actions, and active promotions.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Gem,
  MapPin,
  Mountain,
  Percent,
  Plane,
  Search,
  ShieldCheck,
  Star,
  StarHalf,
  Tag,
  Umbrella,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { flightApi } from '../services/flightApi';
import { Skeleton } from '../components/ui/skeleton';
import { Promotion } from '../types';
import { formatDateOnly } from '../utils/formatters';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const CLOUD_IMAGE = '/assets/cloud.png';
const PLANE_IMAGE = '/assets/plane.png';


const img = (n: number) => `/assets/ảnh${n}.jpg`;

/* ------------------------------------------------------------------
   STATIC DATA
------------------------------------------------------------------- */
interface Destination {
  id: string;
  city: string;
  country: string;
  image: string;
  rating: number;
  fromPrice: number;
}

const DESTINATIONS: Destination[] = [
  { id: 'SGN', city: 'Ho Chi Minh City', country: 'Vietnam', image: img(1), rating: 4, fromPrice: 79 },
  { id: 'DAD', city: 'Da Nang', country: 'Vietnam', image: img(2), rating: 5, fromPrice: 65 },
  { id: 'BKK', city: 'New York', country: 'USA', image: img(3), rating: 4.5, fromPrice: 129 },
  { id: 'SIN', city: 'Tokyo', country: 'Japan', image: img(4), rating: 5, fromPrice: 149 },
];

interface FlightDeal {
  id: string;
  title: string;
  route: string;
  image: string;
  price: number;
  duration: string;
  seats: number;
  cabin: string;
  rating: number;
  reviews: number;
  description: string;
}

const FLIGHT_DEALS: FlightDeal[] = [
  {
    id: 'JT-101',
    title: 'Hanoi to Da Nang Express',
    route: 'HAN → DAD',
    image: img(5),
    price: 59,
    duration: '1h 20m',
    seats: 12,
    cabin: 'Economy',
    rating: 4.6,
    reviews: 238,
    description:
      'A quick non-stop hop to the coast with flexible hold, free seat selection and 20 kg checked baggage included.',
  },
  {
    id: 'JT-204',
    title: 'Saigon to Phu Quoc Getaway',
    route: 'SGN → PQC',
    image: img(6),
    price: 72,
    duration: '1h 05m',
    seats: 8,
    cabin: 'Premium Economy',
    rating: 4.8,
    reviews: 412,
    description:
      'Island-bound mornings with extra legroom, priority boarding and a complimentary light meal on board.',
  },
  {
    id: 'JT-330',
    title: 'Hanoi to Bangkok Direct',
    route: 'HAN → BKK',
    image: img(7),
    price: 139,
    duration: '2h 10m',
    seats: 5,
    cabin: 'Business',
    rating: 4.9,
    reviews: 167,
    description:
      'Lie-flat comfort, lounge access and fast-track security on one of our most popular international routes.',
  },
];

interface TravelStyle {
  id: string;
  title: string;
  routes: number;
  icon: React.ElementType;
  image: string;
  description: string;
  features: string[];
  bestTime: string;
  destinations: string;
}

const TRAVEL_STYLES: TravelStyle[] = [
  {
    id: 'beach',
    title: 'Beach Escapes',
    routes: 25,
    icon: Umbrella,
    image: img(8),
    description:
      'Fly straight to sun, sand and turquoise water. Compare direct and connecting itineraries to the best coastal airports.',
    features: ['Direct flights to coastal hubs', 'Extra baggage for beach gear', 'Flexible hold up to 14 days ahead'],
    bestTime: 'November to April',
    destinations: 'Da Nang, Phu Quoc, Nha Trang, Phuket',
  },
  {
    id: 'city',
    title: 'City Breaks',
    routes: 20,
    icon: Building2,
    image: img(4),
    description:
      'Short hops between vibrant capitals. Perfect for long weekends with early departures and late returns.',
    features: ['Frequent daily departures', 'Easy rescheduling on confirmed trips', 'Live departure boards'],
    bestTime: 'All year round',
    destinations: 'Bangkok, Singapore, Seoul, Tokyo',
  },
  {
    id: 'adventure',
    title: 'Adventure',
    routes: 15,
    icon: Mountain,
    image: img(9),
    description:
      'Reach trailheads, highlands and remote islands with smart connecting itineraries and nearest-airport suggestions.',
    features: ['Nearest served airport with distance', 'Smart connecting itineraries', 'Disruption alerts'],
    bestTime: 'March to June',
    destinations: 'Da Lat, Sapa, Chiang Mai, Bali',
  },
  {
    id: 'family',
    title: 'Family Trips',
    routes: 18,
    icon: Users,
    image: img(2),
    description:
      'Travel together with confidence: group bookings, seats side by side and generous baggage for the whole family.',
    features: ['Group seat selection', 'Child and infant fares', 'Priority boarding for families'],
    bestTime: 'June to August',
    destinations: 'Phu Quoc, Singapore, Hong Kong, Kuala Lumpur',
  },
  {
    id: 'business',
    title: 'Business',
    routes: 12,
    icon: Briefcase,
    image: img(3),
    description:
      'Reliable schedules, fare flexibility and SkyMiles rewards on every confirmed reservation.',
    features: ['Flexible fares', 'Fast-track services', 'Earn SkyMiles automatically'],
    bestTime: 'All year round',
    destinations: 'Hanoi, Ho Chi Minh City, Singapore, Hong Kong',
  },
  {
    id: 'luxury',
    title: 'International Travel',
    routes: 10,
    icon: Gem,
    image: img(1),
    description:
      'Skip the terminal queue. Charter a private jet and fly on your own schedule with total comfort.',
    features: ['Custom departure times', 'Lounge and concierge service', 'Door-to-door ground transfer'],
    bestTime: 'Any time',
    destinations: 'Anywhere we serve, on request',
  },
];

const NEWS = [
  {
    icon: CalendarDays,
    title: 'Summer Travel Festival 2027',
    tag: 'Jun 15 – 17',
    text: 'Join our summer festival with exclusive fares, live music at the airport lounge and surprise upgrades on selected routes. Free entry for all ticketed passengers.',
  },
  {
    icon: Percent,
    title: 'Early Bird Fare Sale',
    tag: 'Up to 30% off',
    text: 'Book more than 30 days in advance and enjoy special fares on domestic and regional routes. Groups of 4 or more get extra checked baggage, and online payment earns a further 5% off.',
  },
  {
    icon: Award,
    title: 'Best Regional Airline',
    tag: 'Top 10 Airlines',
    text: 'We are proud to be voted among the best regional airlines for the third year running, thanks to on-time performance, friendly crews and a seamless booking experience.',
  },
];

const TESTIMONIALS = [
  {
    name: 'William Housten',
    role: 'Frequent business traveller',
    text: 'Booking was effortless. I held my fare for a week, confirmed before the cutoff, and my SkyMiles landed in my account right after the flight. Highly recommended!',
  },
  {
    name: 'Sophia Carter',
    role: 'Beach lover',
    text: 'From searching routes to boarding, everything was clear and well organised. Rescheduling my trip took less than a minute, and the crew were wonderful.',
  },
  {
    name: 'James Anderson',
    role: 'Adventure seeker',
    text: 'The nearest-airport suggestion saved my trip to the highlands. Connecting flights were perfectly timed and the disruption alerts kept me informed all the way.',
  },
];

/* ------------------------------------------------------------------
   SMALL HELPERS
------------------------------------------------------------------- */
const StarRating: React.FC<{ value: number; className?: string }> = ({ value, className = 'w-4 h-4' }) => (
  <div className="flex items-center gap-0.5 text-[#E5B93C]" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => {
      if (i <= Math.floor(value)) return <Star key={i} className={`${className} fill-current`} />;
      if (i - 0.5 <= value) return <StarHalf key={i} className={`${className} fill-current`} />;
      return <Star key={i} className={`${className} text-[#D8CEB4]`} />;
    })}
  </div>
);

const SectionHeading: React.FC<{
  eyebrow: string;
  title: string;
  description?: string;
  center?: boolean;
}> = ({ eyebrow, title, description, center }) => (
  <div className={center ? 'text-center' : ''}>
    <div className={`flex items-center gap-3 mb-4 ${center ? 'justify-center' : ''}`}>
      <span className="block w-[60px] h-0.5 bg-[#A18A2C]" />
      <p className="text-sm font-bold uppercase tracking-widest text-[#745815]">{eyebrow}</p>
    </div>
    <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0E2D1F]">{title}</h2>
    {description && (
      <p className={`mt-4 text-[#4C534B] leading-relaxed ${center ? 'max-w-2xl mx-auto' : 'max-w-xl'}`}>
        {description}
      </p>
    )}
  </div>
);

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, ease: EASE_OUT },
};

/* Destination card (used in the bento grid) */
const DestinationCard: React.FC<{ dest: Destination; className?: string }> = ({ dest, className = '' }) => (
  <Link
    to={`/booking?to=${dest.id}`}
    className={`group relative block overflow-hidden rounded-2xl shadow-lg ${className}`}
  >
    <div
      className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
      style={{ backgroundImage: `url("${dest.image}")` }}
    />
    <div className="absolute inset-0 bg-black/30 transition-colors group-hover:bg-black/20" />

    <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#A18A2C] text-white text-xs font-bold uppercase tracking-wider">
      {dest.country}
    </span>

    <div className="absolute bottom-0 inset-x-0 p-5 text-white bg-gradient-to-t from-black/70 to-transparent">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="font-display text-xl font-bold">{dest.city}</h3>
          <div className="mt-1">
            <StarRating value={dest.rating} className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-right">
          <span className="block text-[11px] uppercase tracking-wider text-white/75">From</span>
          <span className="font-mono-num text-xl font-bold text-[#E5C97B]">${dest.fromPrice}</span>
        </div>
      </div>
    </div>
  </Link>
);

/* ------------------------------------------------------------------
   PAGE
------------------------------------------------------------------- */
export const HomePage: React.FC = () => {
  const { isAuthenticated, isGuest, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [promosLoading, setPromosLoading] = useState(true);
  const [flightNumber, setFlightNumber] = useState('JT-101');
  const [flightDate, setFlightDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().split('T')[0];
  });

  // Travel style detail panel
  const [activeStyle, setActiveStyle] = useState<TravelStyle | null>(null);

  // Testimonials carousel
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const nextSlide = useCallback(() => setSlide((s) => (s + 1) % TESTIMONIALS.length), []);
  const prevSlide = useCallback(
    () => setSlide((s) => (s - 1 + TESTIMONIALS.length) % TESTIMONIALS.length),
    []
  );

  useEffect(() => {
    flightApi
      .getActivePromotions()
      .then(setPromotions)
      .catch(() => {})
      .finally(() => setPromosLoading(false));
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(nextSlide, 4500);
    return () => clearInterval(t);
  }, [paused, nextSlide]);

  // Close detail panel with Escape + lock body scroll while open
  useEffect(() => {
    if (!activeStyle) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setActiveStyle(null);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [activeStyle]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flightNumber.trim() || !flightDate) return;
    navigate(`/flight-details?flightNumber=${encodeURIComponent(flightNumber.trim())}&flightDate=${flightDate}`);
  };

  const handleGuestContinue = () => {
    continueAsGuest();
    navigate('/booking');
  };

  return (
    <div>
      {/* ============================================================
          HERO
      ============================================================ */}
      <section
        className="
  relative isolate
  w-full
  min-h-[clamp(580px,42vw,800px)]
  overflow-hidden
  rounded-b-xl
  bg-[#F5F4ED]
"
      >
        {/* CLOUD BACKGROUND - Continuous movement */}
        <div className="absolute inset-0 -z-20 overflow-hidden">
          <div className="cloud-layer cloud-layer-first" style={{ backgroundImage: `url("${CLOUD_IMAGE}")` }} />
          <div className="cloud-layer cloud-layer-second" style={{ backgroundImage: `url("${CLOUD_IMAGE}")` }} />
        </div>

        {/* LIGHT OVERLAY */}
        <div className="absolute inset-0 -z-10 bg-[#F5F4ED]/20" />

        {/* AIRPLANE - Gentle vertical floating */}
        <div
          className="
absolute
z-0
pointer-events-none
select-none
w-[65%]
max-w-none
right-[-10%]
top-[22%]
plane-floating

max-xl:w-[75%]
max-xl:right-[-15%]

max-lg:w-[85%]
max-lg:right-[-22%]
max-lg:top-[12%]

max-md:w-[110%]
max-md:right-[-32%]
max-md:top-[36%]
max-md:opacity-80
"
        >
          <motion.img
            src={PLANE_IMAGE}
            alt="Jetly Airplane"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.2, ease: EASE_OUT }}
            className="w-full h-auto object-contain"
          />
        </div>

        {/* CONTENT */}
        <div
          className="
    relative z-10
    max-w-[1170px]
    mx-auto
    px-6
    min-h-[clamp(580px,42vw,800px)]
    flex items-center
  "
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE_OUT }}
            className="
        w-full
        max-w-[470px]
        py-20
        space-y-6
      "
          >
            <span className="block text-[#A18B30] text-base font-bold tracking-wide">YOUR JOURNEY STARTS HERE</span>

            <h1
              className="
        font-display
        text-[clamp(2.8rem,4.2vw,4.8rem)]
        font-extrabold
        text-[#0E3826]
        leading-[1.12]
        tracking-tight
      "
            >
              Save Time &amp;
              <br />
              Fly with
              <br />
              Comfort
            </h1>

            <p className="max-w-[430px] text-base sm:text-lg text-[#465047] leading-relaxed">
            Find the right flights, compare available fares, and book your next journey with ease. Whether you're traveling for business or leisure, Jetly makes flight reservations simple and convenient.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/booking"
                className="
            inline-flex items-center justify-center gap-2
            min-w-[165px]
            min-h-[58px]
            px-7
            rounded-full
            bg-[#A18A2C]
            text-white
            text-sm
            font-bold
            uppercase
            tracking-wider
            hover:bg-[#897522]
            transition-all
          "
              >
                Book Now
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/flight-details"
                className="
            inline-flex items-center justify-center
            min-w-[180px]
            min-h-[58px]
            px-7
            rounded-full
            bg-white
            border border-[#E1DCCB]
            text-[#173D2C]
            text-sm
            font-bold
            uppercase
            tracking-wider
            hover:bg-[#F0EBDD]
            transition-all
          "
              >
                Read More
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          SEARCH BAND + FEATURES + PROMOTIONS
      ============================================================ */}
      <section className="jetly-page-container py-9 space-y-9">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
          className="
    jetly-flight-search-band
    relative
    w-screen
    left-1/2
    -translate-x-1/2
    overflow-hidden
    bg-[#103B25]
    py-16 sm:py-20
  "
        >
          {/* Decorative background */}
          <div className="flight-pattern flight-pattern-left" />
          <div className="flight-pattern flight-pattern-right" />

          {/* Animated route */}
          <svg className="flight-route-decoration" viewBox="0 0 500 400" fill="none" aria-hidden="true">
            <path
              d="M480 10 C420 120 470 170 350 200 S220 260 250 390"
              stroke="#A99543"
              strokeWidth="2"
              strokeDasharray="7 10"
            />
            <circle cx="350" cy="200" r="12" stroke="#A99543" strokeWidth="2" />
            <circle cx="250" cy="390" r="9" stroke="#A99543" strokeWidth="2" />
          </svg>

          {/* Decorative icons */}
          <div className="flight-decoration-icon flight-icon-location">
            <MapPin />
          </div>
          <div className="flight-decoration-icon flight-icon-plane">
            <Plane />
          </div>

          {/* Main content */}
          <div className="relative z-10 w-full max-w-[1200px] mx-auto px-5 sm:px-8">
            {/* Flight lookup form */}
            <form onSubmit={handleLookupSubmit} className="w-full">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr] gap-4">
                {/* Flight Number */}
                <div>
                  <label className="flight-input-label">Flight Number</label>
                  <input
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="e.g. JT-101"
                    className="flight-search-input font-mono-num"
                    required
                  />
                </div>

                {/* Departure Date */}
                <div>
                  <label className="flight-input-label">Departure Date</label>
                  <input
                    type="date"
                    value={flightDate}
                    onChange={(e) => setFlightDate(e.target.value)}
                    className="flight-search-input font-mono-num"
                    required
                  />
                </div>

                {/* Submit */}
                <div className="flex flex-col justify-end">
                  <label className="flight-input-label invisible">Submit</label>
                  <button
                    type="submit"
                    className="
              w-full
              min-h-[54px]
              rounded-full
              bg-[#AA9637]
              text-white
              text-sm
              font-bold
              uppercase
              tracking-wider
              hover:bg-[#BEA947]
              hover:-translate-y-0.5
              transition-all
              inline-flex
              items-center
              justify-center
              gap-2
            "
                  >
                    <Search className="w-4 h-4" />
                    Search Flight Status
                  </button>
                </div>
              </div>
            </form>

            {/* Guest / Account options */}
            {!isAuthenticated && (
              <div
                className="
        mt-8
        pt-6
        border-t border-white/10
        flex flex-col
        lg:flex-row
        lg:items-center
        lg:justify-between
        gap-5
      "
              >
                <p className="text-sm text-white/65">Choose how you want to continue:</p>

                <div className="flex flex-wrap gap-3">
                  <Link to="/login" className="flight-account-btn flight-account-primary">
                  Sign In
                  </Link>

                  <Link to="/login?tab=register" className="flight-account-btn flight-account-secondary">
                    Create Account
                  </Link>

                  <button
                    type="button"
                    onClick={handleGuestContinue}
                    className={`flight-account-btn ${isGuest ? 'flight-account-active' : 'flight-account-secondary'}`}
                  >
                    Continue as Guest
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="jetly-card rounded-2xl p-6 space-y-3 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">Smart City and Route Search</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Resolves duplicate city names by state or country, suggests the nearest served airport with exact
              distance, and builds connecting itineraries.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-3 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">Flexible Hold and Rescheduling</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Block tickets free of charge more than 14 days before departure, confirm anytime before the cutoff, or
              reschedule confirmed trips.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-3 sm:col-span-2 lg:col-span-1 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">SkyMiles Rewards and Alerts</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Earn mileage automatically on every confirmed reservation and see instant disruption notices for any
              last-minute flight schedule change.
            </p>
          </div>
        </div>

        {promosLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-7 w-64 rounded-lg bg-[#E4DCC6]/60" />
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <Skeleton className="h-32 rounded-2xl bg-[#E4DCC6]/50" />
              <Skeleton className="h-32 rounded-2xl bg-[#E4DCC6]/50" />
              <Skeleton className="h-32 rounded-2xl bg-[#E4DCC6]/50 hidden xl:block" />
            </div>
          </div>
        ) : (
          promotions.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Special Offers</p>
                  <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold text-[#0E2D1F]">
                    Active Airline Promotions
                  </h2>
                </div>
                <Link
                  to="/booking"
                  className="text-sm font-bold text-[#745815] hover:underline inline-flex items-center gap-1.5"
                >
                  Apply on Booking <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {promotions.map((promo) => (
                  <div
                    key={promo.promotionId}
                    className="jetly-card rounded-2xl p-6 flex items-center justify-between gap-4 border-l-4 border-l-[#745815]"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#745815] font-mono-num">
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Valid {formatDateOnly(promo.startDate)} – {formatDateOnly(promo.endDate)}
                        </span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">{promo.description}</h3>
                      <p className="text-sm text-[#4C534B] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                        Available during checkout for registered passengers
                      </p>
                    </div>
                    <div className="shrink-0 px-4 py-3 rounded-2xl bg-[#0E2D1F] text-center">
                      <span className="font-mono-num block text-2xl font-bold text-[#E5C97B]">
                        {promo.discountPercent}%
                      </span>
                      <span className="text-xs uppercase tracking-wider text-white/85">OFF</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </section>

      {/* ============================================================
          SECTION 2 — POPULAR DESTINATIONS
      ============================================================ */}
      <section className="py-16 sm:py-20">
        <div className="jetly-page-container">
          <motion.div {...fadeUp} className="grid lg:grid-cols-2 gap-6 lg:gap-12 items-end mb-12">
            <SectionHeading eyebrow="Popular Destinations" title="Escape to Your Next Destination" />
            <p className="text-[#4C534B] leading-relaxed">
              Discover sun-soaked coastlines, buzzing capitals and hidden island gems. From busy city hubs to quiet
              resort airports, your next journey is only a few clicks away.
            </p>
          </motion.div>

          <motion.div
            {...fadeUp}
            className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:h-[500px]"
          >
            <DestinationCard dest={DESTINATIONS[0]} className="h-[360px] lg:h-full" />
            <DestinationCard dest={DESTINATIONS[1]} className="h-[360px] lg:h-full" />
            <div className="sm:col-span-2 grid grid-rows-2 gap-5 h-[500px] lg:h-full">
              <DestinationCard dest={DESTINATIONS[2]} />
              <DestinationCard dest={DESTINATIONS[3]} />
            </div>
          </motion.div>

          <div className="text-center mt-10">
            <Link
              to="/booking"
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 rounded-full bg-[#A18A2C] hover:bg-[#897522] text-white text-sm font-bold uppercase tracking-wider transition-all"
            >
              Explore More <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 3 — POPULAR FLIGHT DEALS
      ============================================================ */}
      <section className="pb-20">
        <div className="jetly-page-container">
          <motion.div {...fadeUp}>
            <SectionHeading
              center
              eyebrow="Top Flight Deals"
              title="Popular Flight Packages"
              description="Hand-picked routes with great fares, flexible hold options and everything you need for a smooth journey from takeoff to landing."
            />
          </motion.div>

          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {FLIGHT_DEALS.map((deal, i) => (
              <motion.article
                key={deal.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.55, delay: i * 0.1, ease: EASE_OUT }}
                className="jetly-card rounded-2xl overflow-hidden flex flex-col hover:-translate-y-1 transition-transform duration-300"
              >
                <div
                  className="relative h-56 bg-cover bg-center"
                  style={{ backgroundImage: `url("${deal.image}")` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                  <div className="absolute top-4 right-4 px-4 py-2 rounded-xl bg-[#0E2D1F] text-center shadow-lg">
                    <span className="block text-[10px] uppercase tracking-wider text-white/75">From</span>
                    <span className="font-mono-num text-lg font-bold text-[#E5C97B] leading-none">${deal.price}</span>
                    <span className="block text-[10px] text-white/75">/ person</span>
                  </div>

                  <div className="absolute bottom-3 inset-x-3 flex flex-wrap gap-2 text-xs text-white font-semibold">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                      <Clock className="w-3.5 h-3.5" /> {deal.duration}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                      <Users className="w-3.5 h-3.5" /> {deal.seats} seats left
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                      <MapPin className="w-3.5 h-3.5" /> {deal.route}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex flex-col flex-1 gap-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">{deal.cabin}</p>
                  <h3 className="font-display text-xl font-bold text-[#0E2D1F]">{deal.title}</h3>

                  <div className="flex items-center gap-2 text-sm text-[#4C534B]">
                    <StarRating value={deal.rating} />
                    <span>({deal.reviews} reviews)</span>
                  </div>

                  <p className="text-sm text-[#4C534B] leading-relaxed flex-1">{deal.description}</p>

                  <Link
                    to="/booking"
                    className="mt-2 inline-flex items-center justify-center gap-2 min-h-[48px] rounded-full border border-[#E4DCC6] bg-white text-[#173D2C] text-sm font-bold hover:bg-[#0E2D1F] hover:text-white hover:border-[#0E2D1F] transition-all"
                  >
                    Book Now <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              to="/booking"
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-8 rounded-full bg-[#A18A2C] hover:bg-[#897522] text-white text-sm font-bold uppercase tracking-wider transition-all"
            >
              Explore More <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          PROMO BANNER (mid-page)
      ============================================================ */}
      <section
        className="relative bg-cover bg-center py-16 px-5 text-white"
        style={{ backgroundImage: `url("${img(9)}")` }}
      >
        <div className="absolute inset-0 bg-[#0E2D1F]/70" />
        <motion.div {...fadeUp} className="relative z-10 max-w-[900px] mx-auto text-center">
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold">Earn Double SkyMiles This Season</h2>
          <p className="mt-4 text-base sm:text-lg text-white/85">
            Book any confirmed round trip before the end of the month and collect twice the miles — redeem them for
            upgrades, extra baggage or free flights.
          </p>
          <Link
            to={isAuthenticated ? '/booking' : '/login?tab=register'}
            className="mt-7 inline-flex items-center justify-center gap-2 min-h-[52px] px-8 rounded-full bg-[#E5C97B] hover:bg-[#EBD68F] text-[#0E2D1F] text-sm font-bold uppercase tracking-wider transition-all"
          >
            {isAuthenticated ? 'Book & Earn Miles' : 'Join SkyMiles Free'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </section>

      {/* ============================================================
          SECTION 4 — TRAVEL BY STYLE
      ============================================================ */}
      <section className="py-16 sm:py-20">
        <div className="jetly-page-container">
          <motion.div {...fadeUp}>
            <SectionHeading
              center
              eyebrow="Fly Your Way"
              title="Find Flights by Travel Style"
              description="Tell us how you like to travel and we will show the routes that suit you best."
            />
          </motion.div>

          <div className="mt-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {TRAVEL_STYLES.map((style, i) => {
              const Icon = style.icon;
              return (
                <motion.button
                  key={style.id}
                  type="button"
                  onClick={() => setActiveStyle(style)}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.45, delay: i * 0.06, ease: EASE_OUT }}
                  className="group jetly-card rounded-2xl p-5 text-center hover:-translate-y-1 hover:border-[#A18A2C] transition-all duration-200"
                >
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center group-hover:bg-[#0E2D1F] group-hover:text-[#E5C97B] transition-colors">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="mt-4 font-display font-bold text-[#0E2D1F]">{style.title}</h3>
                  <p className="mt-1 text-sm text-[#4C534B]">{style.routes} Routes</p>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Detail panel (replaces modal from the Blade version) */}
      <AnimatePresence>
        {activeStyle && (
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            onClick={() => setActiveStyle(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="travel-style-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between bg-[#0E2D1F] text-white px-6 py-4">
                <h3 id="travel-style-title" className="font-display text-xl font-bold">
                  {activeStyle.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveStyle(null)}
                  className="p-1.5 rounded-full hover:bg-white/15 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid md:grid-cols-2">
                <img
                  src={activeStyle.image}
                  alt={activeStyle.title}
                  className="w-full h-56 md:h-full object-cover"
                />
                <div className="p-6 space-y-4 text-[#4C534B]">
                  <h4 className="font-display font-bold text-[#0E2D1F]">Details</h4>
                  <p className="leading-relaxed">{activeStyle.description}</p>
                  <ul className="space-y-2">
                    {activeStyle.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <ShieldCheck className="w-4 h-4 mt-0.5 text-emerald-700 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm">
                    <strong className="text-[#0E2D1F]">Best time to fly:</strong> {activeStyle.bestTime}
                  </p>
                  <p className="text-sm">
                    <strong className="text-[#0E2D1F]">Popular destinations:</strong> {activeStyle.destinations}
                  </p>
                  <Link
                    to="/booking"
                    onClick={() => setActiveStyle(null)}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-full bg-[#A18A2C] hover:bg-[#897522] text-white text-sm font-bold uppercase tracking-wider transition-all"
                  >
                    Search Flights <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============================================================
          SECTION 5 — NEWS & OFFERS
      ============================================================ */}
      <section className="py-16 sm:py-20 bg-[#EFE9DA]/60">
        <div className="jetly-page-container">
          <motion.div {...fadeUp}>
            <SectionHeading
              center
              eyebrow="News & Events"
              title="Latest Updates"
              description="Follow our newest announcements, events and fare promotions so you never miss a great opportunity to fly."
            />
          </motion.div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {NEWS.map((item, i) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.55, delay: i * 0.1, ease: EASE_OUT }}
                  className="jetly-card rounded-2xl p-7 text-center shadow-lg hover:-translate-y-1 transition-transform duration-300"
                >
                  <div className="mx-auto w-16 h-16 rounded-2xl bg-[#0E2D1F] text-[#E5C97B] flex items-center justify-center">
                    <Icon className="w-8 h-8" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-[#0E2D1F]">{item.title}</h3>
                  <p className="mt-1 font-mono-num text-sm font-semibold text-[#745815]">{item.tag}</p>
                  <p className="mt-4 text-sm text-[#4C534B] leading-relaxed">{item.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 6 — TESTIMONIALS
      ============================================================ */}
      <section className="py-16 sm:py-20">
        <div className="jetly-page-container">
          <motion.div {...fadeUp}>
            <SectionHeading
              center
              eyebrow="Testimonials"
              title="What Our Passengers Say"
              description="Real experiences from travellers who trusted us with their journeys."
            />
          </motion.div>

          <div
            className="relative mt-12 max-w-3xl mx-auto"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="relative min-h-[340px] sm:min-h-[300px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={slide}
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35, ease: EASE_OUT }}
                  className="jetly-card rounded-3xl p-8 sm:p-10 text-center shadow-lg"
                >
                  <div className="mx-auto w-20 h-20 rounded-full bg-[#0E2D1F] text-[#E5C97B] flex items-center justify-center font-display text-2xl font-bold ring-4 ring-[#EFE9DA]">
                    {TESTIMONIALS[slide].name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                  </div>
                  <div className="mt-4 flex justify-center">
                    <StarRating value={5} className="w-5 h-5" />
                  </div>
                  <p className="mt-5 text-base sm:text-lg text-[#31382F] leading-relaxed italic">
                    “{TESTIMONIALS[slide].text}”
                  </p>
                  <h4 className="mt-6 font-display text-lg font-bold text-[#0E2D1F]">{TESTIMONIALS[slide].name}</h4>
                  <p className="text-sm text-[#745815]">{TESTIMONIALS[slide].role}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Controls */}
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous review"
              className="absolute top-1/2 -translate-y-1/2 -left-3 sm:-left-14 w-11 h-11 rounded-full bg-white border border-[#E4DCC6] text-[#0E2D1F] shadow-md flex items-center justify-center hover:bg-[#0E2D1F] hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next review"
              className="absolute top-1/2 -translate-y-1/2 -right-3 sm:-right-14 w-11 h-11 rounded-full bg-white border border-[#E4DCC6] text-[#0E2D1F] shadow-md flex items-center justify-center hover:bg-[#0E2D1F] hover:text-white transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Indicators */}
            <div className="mt-6 flex justify-center gap-2">
              {TESTIMONIALS.map((t, i) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setSlide(i)}
                  aria-label={`Go to review ${i + 1}`}
                  className={`h-2.5 rounded-full transition-all ${
                    i === slide ? 'w-8 bg-[#A18A2C]' : 'w-2.5 bg-[#D8CEB4] hover:bg-[#A18A2C]/60'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};