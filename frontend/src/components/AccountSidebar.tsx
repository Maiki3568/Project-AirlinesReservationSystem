import React from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarCheck, Plane, User } from 'lucide-react';

export const AccountSidebar: React.FC = () => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-gradient-to-r from-[#c7aa57] to-[#a98b39] text-white shadow-sm'
        : 'text-[#2b3b32] hover:bg-[#f2ecdf]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-3 space-y-1.5">
        <NavLink to="/account" className={linkClass}>
          <User className="w-4 h-4" />
          Account Overview
        </NavLink>
        <NavLink to="/my-bookings" className={linkClass}>
          <CalendarCheck className="w-4 h-4" />
          My Bookings
        </NavLink>
        <NavLink to="/booking" className={linkClass}>
          <Plane className="w-4 h-4" />
          Book New Flight
        </NavLink>
      </div>
    </aside>
  );
};
