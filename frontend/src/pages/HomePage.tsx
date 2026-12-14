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
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFE7D3] border border-[#DFD2B2] text-[#7F631F] text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Jetly Aviation Reservations
            </span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[3.1rem] font-bold text-[#103222] leading-[1.1]">
              Save Time &amp; Fly with{' '}
              <span className="text-[#9A7B2C]">Quiet Comfort</span>
            </h1>
            <p className="text-sm sm:text-base text-[#4D564E] max-w-xl leading-relaxed">
              Check live departure boards, compare cabin inventory across direct and connecting itineraries, hold fares
              without commitment, and manage every leg of your journey with clarity.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/booking"
                className="px-6 py-3 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                Book Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/flight-details"
                className="px-6 py-3 rounded-full bg-white/95 border border-[#DED4BA] text-[#103222] text-xs font-bold uppercase tracking-wider hover:bg-[#F0EAD9] transition inline-flex items-center gap-2"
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
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#9A7B2C]">Quick Access</p>
                  <h2 className="font-display text-xl font-bold text-[#103222]">Query Flight Details</h2>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#103222] text-[#D4B663] flex items-center justify-center shadow-xs">
                  <Plane className="w-5 h-5" />
                </div>
              </div>

              <form onSubmit={handleLookupSubmit} className="space-y-3.5">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3C463E] mb-1">Flight Number</label>
                    <input
                      type="text"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="e.g. JT-101"
                      className="font-mono-num w-full px-3.5 py-2.5 rounded-xl border border-[#DED4BA] bg-[#FAF7F0] text-sm text-[#103222] focus:outline-none focus:ring-2 focus:ring-[#9A7B2C]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C463E] mb-1">Flight Date</label>
                    <input
                      type="date"
                      value={flightDate}
                      onChange={(e) => setFlightDate(e.target.value)}
                      className="font-mono-num w-full px-3.5 py-2.5 rounded-xl border border-[#DED4BA] bg-[#FAF7F0] text-sm text-[#103222] focus:outline-none focus:ring-2 focus:ring-[#9A7B2C]"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl jetly-green-btn text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Check Departure &amp; Arrival Times
                </button>
              </form>

              {!isAuthenticated && (
                <div className="pt-3.5 border-t border-[#EFE8D8]">
                  <p className="text-xs font-semibold text-[#4B5149] mb-2.5">
                    Choose how you want to continue:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Link
                      to="/login"
                      className="px-3 py-2.5 rounded-xl bg-[#103222] text-[#FAF7F0] text-xs font-semibold text-center hover:bg-[#184730] transition"
                    >
                      Registered Login
                    </Link>
                    <Link
                      to="/login?tab=register"
                      className="px-3 py-2.5 rounded-xl border border-[#9A7B2C] text-[#7F631F] text-xs font-semibold text-center hover:bg-[#FAF4E4] transition"
                    >
                      Create Account
                    </Link>
                    <button
                      type="button"
                      onClick={handleGuestContinue}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        isGuest
                          ? 'bg-[#EFE7D3] border-[#9A7B2C] text-[#103222]'
                          : 'border-[#DED4BA] text-[#3C443D] hover:bg-[#F0EAD9]'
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

      <section className="jetly-page-container py-8 space-y-8">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="jetly-card rounded-2xl p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F0EAD9] text-[#9A7B2C] flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="font-display text-base font-bold text-[#103222]">Smart City &amp; Route Search</h3>
            <p className="text-xs sm:text-sm text-[#5C5B52] leading-relaxed">
              Resolves duplicate city names by state or country, suggests the nearest served airport with exact distance, and builds connecting itineraries.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-5 space-y-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F0EAD9] text-[#9A7B2C] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <h3 className="font-display text-base font-bold text-[#103222]">Flexible Hold &amp; Rescheduling</h3>
            <p className="text-xs sm:text-sm text-[#5C5B52] leading-relaxed">
              Block tickets free of charge more than 14 days before departure, confirm anytime before the cutoff, or reschedule confirmed trips.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-5 space-y-2.5 sm:col-span-2 lg:col-span-1">
            <div className="w-9 h-9 rounded-xl bg-[#F0EAD9] text-[#9A7B2C] flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <h3 className="font-display text-base font-bold text-[#103222]">SkyMiles Rewards &amp; Alerts</h3>
            <p className="text-xs sm:text-sm text-[#5C5B52] leading-relaxed">
              Earn mileage automatically on every confirmed reservation and see instant disruption notices for any last-minute flight schedule change.
            </p>
          </div>
        </div>

        {promosLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-7 w-64 rounded-lg bg-[#E6DEC8]/60" />
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/50" />
              <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/50" />
              <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/50 hidden xl:block" />
            </div>
          </div>
        ) : promotions.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Special Offers</p>
                <h2 className="font-display text-2xl font-bold text-[#103222]">Active Airline Promotions</h2>
              </div>
              <Link to="/booking" className="text-xs font-bold text-[#9A7B2C] hover:underline inline-flex items-center gap-1">
                Apply on Booking <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {promotions.map((promo) => (
                <div
                  key={promo.promotionId}
                  className="jetly-card rounded-2xl p-5 flex items-center justify-between gap-4 border-l-4 border-l-[#9A7B2C]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7F631F] font-mono-num">
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Valid {formatDateOnly(promo.startDate)} – {formatDateOnly(promo.endDate)}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#103222]">{promo.description}</h3>
                    <p className="text-xs text-[#5C5B52] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      Available during checkout for registered passengers
                    </p>
                  </div>
                  <div className="shrink-0 px-3.5 py-2.5 rounded-2xl bg-[#103222] text-center">
                    <span className="font-mono-num block text-xl font-bold text-[#E2C673]">{promo.discountPercent}%</span>
                    <span className="text-[10px] uppercase tracking-wider text-white/80">OFF</span>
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
