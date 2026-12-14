import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, CalendarDays, PlaneTakeoff, Settings, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminSidebar: React.FC = () => {
  const { isAdmin } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-4 py-2.5 lg:py-3 rounded-xl text-sm sm:text-[15px] font-semibold transition-colors min-h-[42px] ${
      isActive
        ? 'bg-[#0E2D1F] text-[#FAF7F0] shadow-xs'
        : 'text-[#183024] hover:bg-[#EFE9DA]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-2.5 lg:p-3 flex flex-wrap lg:flex-col gap-1.5">
        <NavLink to="/admin" end className={linkClass}>
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span>Dashboard and Reports</span>
        </NavLink>
        <NavLink to="/admin/flights" className={linkClass}>
          <PlaneTakeoff className="w-4 h-4 shrink-0" />
          <span>Manage Flights</span>
        </NavLink>
        <NavLink to="/admin/bookings" className={linkClass}>
          <CalendarDays className="w-4 h-4 shrink-0" />
          <span>Bookings and Tickets</span>
        </NavLink>
        {isAdmin && (
          <>
            <NavLink to="/admin/users" className={linkClass}>
              <Users className="w-4 h-4 shrink-0" />
              <span>User Accounts</span>
            </NavLink>
            <NavLink to="/admin/policies" className={linkClass}>
              <Settings className="w-4 h-4 shrink-0" />
              <span>Policies and Promos</span>
            </NavLink>
          </>
        )}
      </div>
    </aside>
  );
};
