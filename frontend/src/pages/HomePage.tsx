import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, Plane, Search, ShieldCheck, Sparkles, Tag, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { flightApi } from '../services/flightApi';
import { Promotion } from '../types';
import { formatDateOnly } from '../utils/formatters';

export const HomePage: React.FC = () => {
  const { isAuthenticated, isGuest, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [flightNumber, setFlightNumber] = useState('JT-101');
  const [flightDate, setFlightDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().split('T')[0];
  });

  useEffect(() => {
    flightApi.getActivePromotions().then(setPromotions).catch(() => {});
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
      <section className="jetly-hero-clouds border-b border-[#ece5d5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#efe7d3] text-[#8d7128] text-xs font-semibold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Jetly Aviation Reservations
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#123524] leading-[1.12]">
              Save Time &amp; Fly with Comfort
            </h1>
            <p className="text-base text-[#545952] max-w-xl leading-relaxed">
              Check real-time flight schedules, compare cabin availability across direct and transfer itineraries,
              reserve or block seats ahead of time, and manage every milestone of your journey in one place.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/booking"
                className="px-7 py-3.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
              >
                Book Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/flight-details"
                className="px-7 py-3.5 rounded-full bg-white border border-[#ded5c1] text-[#123524] text-xs font-bold uppercase tracking-wider hover:bg-[#f4efe4] transition inline-flex items-center gap-2"
              >
                Lookup Flight
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="jetly-card rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[#efe8d8] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#9c7e32]">SRS 3.10 Quick Access</p>
                  <h2 className="font-display text-2xl font-bold text-[#123524]">Query Flight Details</h2>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-[#123524] text-[#d4b663] flex items-center justify-center">
                  <Plane className="w-5 h-5" />
                </div>
              </div>

              <form onSubmit={handleLookupSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3f4941] mb-1.5">Flight Number</label>
                    <input
                      type="text"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="e.g. JT-101"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#ded5c1] bg-[#faf8f3] text-sm focus:outline-none focus:ring-2 focus:ring-[#b49642]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3f4941] mb-1.5">Flight Date</label>
                    <input
                      type="date"
                      value={flightDate}
                      onChange={(e) => setFlightDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#ded5c1] bg-[#faf8f3] text-sm focus:outline-none focus:ring-2 focus:ring-[#b49642]"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl jetly-green-btn text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Check Departure &amp; Arrival Times
                </button>
              </form>

              {!isAuthenticated && (
                <div className="pt-4 border-t border-[#efe8d8]">
                  <p className="text-xs font-semibold text-[#4b5149] mb-3">
                    Choose how you want to continue (SRS 3.1):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <Link
                      to="/login"
                      className="px-3 py-2.5 rounded-xl bg-[#123524] text-white text-xs font-semibold text-center hover:bg-[#194731] transition"
                    >
                      Registered Login
                    </Link>
                    <Link
                      to="/login?tab=register"
                      className="px-3 py-2.5 rounded-xl border border-[#b49642] text-[#8d7128] text-xs font-semibold text-center hover:bg-[#faf4e4] transition"
                    >
                      Create Account
                    </Link>
                    <button
                      type="button"
                      onClick={handleGuestContinue}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition ${
                        isGuest
                          ? 'bg-[#efe7d3] border-[#9c7e32] text-[#123524]'
                          : 'border-[#ded5c1] text-[#3c443d] hover:bg-[#f4efe4]'
                      }`}
                    >
                      Continue as Guest
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="jetly-card rounded-2xl p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#f4efe4] text-[#9c7e32] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#123524]">Smart City &amp; Route Search</h3>
            <p className="text-sm text-[#5c625a]">
              Resolves duplicate city names by region, suggests the nearest served airport with exact distance, and finds connecting itineraries.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#f4efe4] text-[#9c7e32] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#123524]">Flexible Hold &amp; Rescheduling</h3>
            <p className="text-sm text-[#5c625a]">
              Block tickets free of charge more than 2 weeks before departure, confirm anytime before the cutoff, or reschedule confirmed trips.
            </p>
          </div>
          <div className="jetly-card rounded-2xl p-6 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#f4efe4] text-[#9c7e32] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#123524]">SkyMiles Rewards &amp; Alerts</h3>
            <p className="text-sm text-[#5c625a]">
              Earn mileage automatically on every confirmed reservation and receive highlighted alerts for any last-minute flight time changes.
            </p>
          </div>
        </div>

        {promotions.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Special Offers</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123524]">Active Airline Promotions</h2>
              </div>
              <Link to="/booking" className="text-xs font-bold text-[#9c7e32] hover:underline inline-flex items-center gap-1">
                Apply on Booking <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 gap-5">
              {promotions.map((promo) => (
                <div
                  key={promo.promotionId}
                  className="jetly-card rounded-2xl p-6 flex items-center justify-between gap-4 border-l-4 border-l-[#b49642]"
                >
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9c7e32]">
                      <Tag className="w-3.5 h-3.5" />
                      Valid {formatDateOnly(promo.startDate)} – {formatDateOnly(promo.endDate)}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#123524]">{promo.description}</h3>
                    <p className="text-xs text-[#61655e] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Available during checkout for registered passengers
                    </p>
                  </div>
                  <div className="shrink-0 px-4 py-3 rounded-2xl bg-[#123524] text-center">
                    <span className="block text-2xl font-bold text-[#e2c673]">{promo.discountPercent}%</span>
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
