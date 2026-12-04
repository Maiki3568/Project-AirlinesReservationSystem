import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#f4efe4] border-t border-[#e5dcc9] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5d5b53]">
        <div>
          &copy; {new Date().getFullYear()} Jetly Airlines Reservation System. All rights reserved.
        </div>
        <div className="flex items-center gap-6">
          <Link to="/" className="hover:text-[#123524] transition">Home</Link>
          <Link to="/booking" className="hover:text-[#123524] transition">Search Flights</Link>
          <Link to="/flight-details" className="hover:text-[#123524] transition">Flight Lookup</Link>
          <Link to="/login" className="hover:text-[#123524] transition">Member Access</Link>
        </div>
      </div>
    </footer>
  );
};
