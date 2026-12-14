import React from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarCheck, Plane, User } from 'lucide-react';

export const AccountSidebar: React.FC = () => {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-4 py-2.5 lg:py-3 rounded-xl text-sm sm:text-[15px] font-semibold transition-colors min-h-[42px] ${
      isActive
        ? 'bg-[#0E2D1F] text-[#FAF7F0] shadow-xs'
        : 'text-[#183024] hover:bg-[#EFE9DA]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-2.5 lg:p-3 flex flex-wrap lg:flex-col gap-1.5">
        <NavLink to="/account" className={linkClass}>
          <User className="w-4 h-4 shrink-0" />
          <span>Account Overview</span>
        </NavLink>
        <NavLink to="/my-bookings" className={linkClass}>
          <CalendarCheck className="w-4 h-4 shrink-0" />
          <span>My Bookings</span>
        </NavLink>
        <NavLink to="/booking" className={linkClass}>
          <Plane className="w-4 h-4 shrink-0" />
          <span>Book New Flight</span>
        </NavLink>
      </div>
    </aside>
  );
};
