import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#f4efe4]/85 backdrop-blur border-t border-[#e5dcc9] mt-10">
      <div className="jetly-page-container py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5d5b53]">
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
