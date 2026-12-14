import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Calendar, Compass, Plane, Search, ShieldCheck, Sparkles, Tag, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { flightApi } from '../services/flightApi';
import { Skeleton } from '../components/ui/skeleton';
import { Promotion } from '../types';
import { formatDateOnly } from '../utils/formatters';

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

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

  useEffect(() => {
    flightApi
      .getActivePromotions()
      .then(setPromotions)
      .catch(() => {})
      .finally(() => setPromosLoading(false));
  }, []);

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
      <section className="jetly-poster-band">
        <div className="jetly-page-container grid lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="lg:col-span-6 space-y-5"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EFE7D3] border border-[#DFD2B2] text-[#745815] text-xs font-bold tracking-wider uppercase">
              <Sparkles className="w-4 h-4" />
              Jetly Aviation Reservations
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold text-[#0E2D1F] leading-[1.12]">
              Save Time and Fly with{' '}
              <span className="text-[#745815]">Quiet Comfort</span>
            </h1>
            <p className="text-base sm:text-[17px] text-[#3F4840] max-w-xl leading-relaxed">
              Check live departure boards, compare cabin inventory across direct and connecting itineraries, hold fares
              without commitment, and manage every leg of your journey with clarity.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to="/booking"
                className="px-7 py-3.5 min-h-[46px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                Book Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/flight-details"
                className="px-7 py-3.5 min-h-[46px] rounded-full bg-white border border-[#D8CEB4] text-[#0E2D1F] text-sm font-bold uppercase tracking-wider hover:bg-[#EFE9DA] transition-colors inline-flex items-center gap-2"
              >
                Lookup Flight
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
            className="lg:col-span-6"
          >
            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#EFE8D8] pb-3.5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Quick Access</p>
                  <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Query Flight Details</h2>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#0E2D1F] text-[#E5C97B] flex items-center justify-center shadow-xs">
                  <Plane className="w-5 h-5" />
                </div>
              </div>

              <form onSubmit={handleLookupSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight Number</label>
                    <input
                      type="text"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="e.g. JT-101"
                      className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-[#FAF7F0] text-[15px] text-[#0E2D1F] focus:outline-none focus:ring-2 focus:ring-[#745815]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight Date</label>
                    <input
                      type="date"
                      value={flightDate}
                      onChange={(e) => setFlightDate(e.target.value)}
                      className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-[#FAF7F0] text-[15px] text-[#0E2D1F] focus:outline-none focus:ring-2 focus:ring-[#745815]"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 min-h-[44px] rounded-xl jetly-green-btn text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Check Departure and Arrival Times
                </button>
              </form>

              {!isAuthenticated && (
                <div className="pt-3.5 border-t border-[#EFE8D8]">
                  <p className="text-sm font-semibold text-[#3F4840] mb-2.5">
                    Choose how you want to continue:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <Link
                      to="/login"
                      className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0E2D1F] text-[#FAF7F0] text-sm font-semibold text-center inline-flex items-center justify-center hover:bg-[#16422E] transition-colors"
                    >
                      Registered Login
                    </Link>
                    <Link
                      to="/login?tab=register"
                      className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#745815] text-[#745815] text-sm font-semibold text-center inline-flex items-center justify-center hover:bg-[#FAF4E4] transition-colors"
                    >
                      Create Account
                    </Link>
                    <button
                      type="button"
                      onClick={handleGuestContinue}
                      className={`px-3.5 py-2.5 min-h-[42px] rounded-xl border text-sm font-semibold transition-colors ${
                        isGuest
                          ? 'bg-[#EFE7D3] border-[#745815] text-[#0E2D1F]'
                          : 'border-[#D8CEB4] text-[#2E3830] hover:bg-[#EFE9DA]'
                      }`}
                    >
                      Continue as Guest
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="jetly-page-container py-9 space-y-9">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="jetly-card rounded-2xl p-6 space-y-3 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">Smart City and Route Search</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Resolves duplicate city names by state or country, suggests the nearest served airport with exact distance, and builds connecting itineraries.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-3 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">Flexible Hold and Rescheduling</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Block tickets free of charge more than 14 days before departure, confirm anytime before the cutoff, or reschedule confirmed trips.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-3 sm:col-span-2 lg:col-span-1 hover:-translate-y-0.5 transition-transform duration-200">
            <div className="w-11 h-11 rounded-xl bg-[#EFE9DA] text-[#745815] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E2D1F]">SkyMiles Rewards and Alerts</h3>
            <p className="text-sm sm:text-[15px] text-[#4C534B] leading-relaxed">
              Earn mileage automatically on every confirmed reservation and see instant disruption notices for any last-minute flight schedule change.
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
        ) : promotions.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Special Offers</p>
                <h2 className="font-display text-2xl sm:text-[1.75rem] font-bold text-[#0E2D1F]">Active Airline Promotions</h2>
              </div>
              <Link to="/booking" className="text-sm font-bold text-[#745815] hover:underline inline-flex items-center gap-1.5">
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
                    <span className="font-mono-num block text-2xl font-bold text-[#E5C97B]">{promo.discountPercent}%</span>
                    <span className="text-xs uppercase tracking-wider text-white/85">OFF</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
