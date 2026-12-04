import React from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, CalendarDays, PlaneTakeoff, Settings, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AdminSidebar: React.FC = () => {
  const { isAdmin } = useAuth();

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
      isActive
        ? 'bg-gradient-to-r from-[#c7aa57] to-[#a98b39] text-white shadow-sm'
        : 'text-[#2b3b32] hover:bg-[#f2ecdf]'
    }`;

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="jetly-card rounded-2xl p-3 space-y-1.5">
        <NavLink to="/admin" end className={linkClass}>
          <BarChart3 className="w-4 h-4" />
          Dashboard & Reports
        </NavLink>
        <NavLink to="/admin/flights" className={linkClass}>
          <PlaneTakeoff className="w-4 h-4" />
          Manage Flights
        </NavLink>
        <NavLink to="/admin/bookings" className={linkClass}>
          <CalendarDays className="w-4 h-4" />
          Bookings & Tickets
        </NavLink>
        {isAdmin && (
          <>
            <NavLink to="/admin/users" className={linkClass}>
              <Users className="w-4 h-4" />
              User Accounts
            </NavLink>
            <NavLink to="/admin/policies" className={linkClass}>
              <Settings className="w-4 h-4" />
              Policies & Promos
            </NavLink>
          </>
        )}
      </div>
    </aside>
  );
};
