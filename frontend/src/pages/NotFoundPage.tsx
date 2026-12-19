/**
 * Fallback 404 page handling unknown URLs and missing flight schedule or reservation resources.
 */
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Compass, Home, Plane, Search } from 'lucide-react';

interface NotFoundState {
  title?: string;
  message?: string;
}

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as NotFoundState | null) || null;

  const title = state?.title || 'Page Not Found';
  const message =
    state?.message ||
    'The route, flight schedule, or ticket reference you requested does not exist or may have moved off our radar.';

  return (
    <div className="min-h-[calc(100vh-190px)] flex items-center justify-center py-10 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
        className="jetly-card rounded-3xl max-w-2xl w-full p-8 sm:p-10 text-center space-y-6"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EFE7D3] text-[#745815] text-xs font-bold uppercase tracking-widest">
          <Compass className="w-4 h-4" />
          Flight Path Off Radar
        </div>

        <div className="relative flex items-center justify-center py-2">
          <span className="font-mono-num text-7xl sm:text-8xl font-bold text-[#0E2D1F] tracking-tight">404</span>
          <div className="ml-4 w-16 h-16 rounded-2xl bg-[#0E2D1F] text-[#E5C97B] flex items-center justify-center shadow-md animate-jetly-jelly">
            <Plane className="w-8 h-8 -rotate-12" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0E2D1F]">{title}</h1>
          <p className="text-base text-[#4C534B] max-w-lg mx-auto leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-6 py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            to="/booking"
            className="px-6 py-3 min-h-[44px] rounded-full jetly-green-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Search Flights
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-3 min-h-[44px] rounded-full bg-white border border-[#D8CEB4] text-sm font-bold uppercase tracking-wider text-[#0E2D1F] hover:bg-[#EFE9DA] transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
};
