import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#F0EAD9]/90 backdrop-blur border-t border-[#E2D8C0] mt-10">
      <div className="jetly-page-container py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C5B52]">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-[#103222] text-sm">Jetly</span>
          <span>&copy; {new Date().getFullYear()} Airlines Reservation System. All rights reserved.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          <Link to="/" className="hover:text-[#103222] font-medium transition">Home</Link>
          <Link to="/booking" className="hover:text-[#103222] font-medium transition">Search Flights</Link>
          <Link to="/flight-details" className="hover:text-[#103222] font-medium transition">Flight Lookup</Link>
          <Link to="/login" className="hover:text-[#103222] font-medium transition">Member Access</Link>
        </div>
      </div>
    </footer>
  );
};
