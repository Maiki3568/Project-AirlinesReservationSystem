import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, CalendarDays, PlaneTakeoff, Settings, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminSidebar: React.FC = () => {
  const { isAdmin } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-4 py-2.5 lg:py-3 rounded-xl text-sm font-medium whitespace-nowrap transition ${
      isActive
        ? 'bg-[#103222] text-[#FAF7F0] shadow-xs'
        : 'text-[#1F3529] hover:bg-[#F0EAD9]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-2.5 lg:p-3 flex lg:flex-col gap-1.5 overflow-x-auto">
        <NavLink to="/admin" end className={linkClass}>
          <BarChart3 className="w-4 h-4 shrink-0" />
          Dashboard and Reports
        </NavLink>
        <NavLink to="/admin/flights" className={linkClass}>
          <PlaneTakeoff className="w-4 h-4 shrink-0" />
          Manage Flights
        </NavLink>
        <NavLink to="/admin/bookings" className={linkClass}>
          <CalendarDays className="w-4 h-4 shrink-0" />
          Bookings and Tickets
        </NavLink>
        {isAdmin && (
          <>
            <NavLink to="/admin/users" className={linkClass}>
              <Users className="w-4 h-4 shrink-0" />
              User Accounts
            </NavLink>
            <NavLink to="/admin/policies" className={linkClass}>
              <Settings className="w-4 h-4 shrink-0" />
              Policies and Promos
            </NavLink>
          </>
        )}
      </div>
    </aside>
  );
};
