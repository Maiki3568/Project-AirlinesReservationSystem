import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#EFE9DA]/90 backdrop-blur border-t border-[#DFD5BC] mt-10">
      <div className="jetly-page-container py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#4C534B]">
        <div className="flex items-center gap-2.5 text-center sm:text-left">
          <span className="font-display font-bold text-[#0E2D1F] text-base">Jetly</span>
          <span>&copy; {new Date().getFullYear()} Airlines Reservation System. All rights reserved.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link to="/" className="hover:text-[#0E2D1F] font-medium transition-colors py-1">
            Home
          </Link>
          <Link to="/booking" className="hover:text-[#0E2D1F] font-medium transition-colors py-1">
            Search Flights
          </Link>
          <Link to="/flight-details" className="hover:text-[#0E2D1F] font-medium transition-colors py-1">
            Flight Lookup
          </Link>
          <Link to="/login" className="hover:text-[#0E2D1F] font-medium transition-colors py-1">
            Member Access
          </Link>
        </div>
      </div>
    </footer>
  );
};
