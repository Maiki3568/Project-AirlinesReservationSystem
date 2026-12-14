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
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFE7D3] text-[#7F631F] text-xs font-bold uppercase tracking-widest">
          <Compass className="w-3.5 h-3.5" />
          Flight Path Off Radar
        </div>

        <div className="relative flex items-center justify-center py-2">
          <span className="font-mono-num text-7xl sm:text-8xl font-bold text-[#103222] tracking-tight">404</span>
          <div className="ml-4 w-14 h-14 rounded-2xl bg-[#103222] text-[#E2C673] flex items-center justify-center shadow-md animate-jetly-jelly">
            <Plane className="w-7 h-7 -rotate-12" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#103222]">{title}</h1>
          <p className="text-sm text-[#5C5B52] max-w-lg mx-auto leading-relaxed">{message}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-6 py-3 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            to="/booking"
            className="px-6 py-3 rounded-full jetly-green-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Search Flights
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-3 rounded-full bg-white border border-[#DED4BA] text-xs font-bold uppercase tracking-wider text-[#103222] hover:bg-[#F0EAD9] transition inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
};
