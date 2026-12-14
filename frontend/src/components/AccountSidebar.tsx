import React from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarCheck, Plane, User } from 'lucide-react';

export const AccountSidebar: React.FC = () => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-4 py-2.5 lg:py-3 rounded-xl text-sm font-medium whitespace-nowrap transition ${
      isActive
        ? 'bg-[#103222] text-[#FAF7F0] shadow-xs'
        : 'text-[#1F3529] hover:bg-[#F0EAD9]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-2.5 lg:p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
        <NavLink to="/account" className={linkClass}>
          <User className="w-4 h-4 shrink-0" />
          Account Overview
        </NavLink>
        <NavLink to="/my-bookings" className={linkClass}>
          <CalendarCheck className="w-4 h-4 shrink-0" />
          My Bookings
        </NavLink>
        <NavLink to="/booking" className={linkClass}>
          <Plane className="w-4 h-4 shrink-0" />
          Book New Flight
        </NavLink>
      </div>
    </aside>
  );
};
