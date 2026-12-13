import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Mail, MapPin, Plane, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isGuest, isCustomer, isStaff, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate('/', { replace: true });
    queueMicrotask(() => {
      logout();
    });
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs font-semibold tracking-wider uppercase transition-colors ${
      isActive ? 'text-[#9c7e32] border-b-2 border-[#9c7e32] pb-1' : 'text-[#2b3b32] hover:text-[#9c7e32]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#faf8f3]/90 backdrop-blur-md border-b border-[#ece5d5]">
      <div className="bg-[#f4efe4]/90 border-b border-[#e8e0cf] text-[11px] text-[#5e5c54]">
        <div className="jetly-page-container h-8 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#9c7e32]" />
              Jetly Aviation Terminal, Global Operations
            </span>
            <span className="hidden sm:flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#9c7e32]" />
              concierge@jetly.com
            </span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <span className="font-medium text-[#123524]">
                Signed in as <strong>{user.firstName} {user.lastName}</strong> ({user.roles.join(', ')})
              </span>
            ) : isGuest ? (
              <span className="font-medium text-[#9c7e32]">Browsing as Guest (Availability & Lookup Only)</span>
            ) : (
              <span>Welcome to Jetly Reservation System</span>
            )}
          </div>
        </div>
      </div>

      <div className="jetly-page-container h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-full bg-[#123524] flex items-center justify-center text-[#d4b663] shadow-sm">
            <Plane className="w-5 h-5 -rotate-12 group-hover:rotate-0 transition-transform" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-[#123524]">Jetly</span>
            <span className="block text-[9px] uppercase tracking-[0.22em] text-[#9c7e32] -mt-1">
              Airlines Reservation
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          <NavLink to="/booking" className={navClass}>
            Booking
          </NavLink>
          <NavLink to="/flight-details" className={navClass}>
            Flight Details
          </NavLink>
          {isCustomer && (
            <>
              <NavLink to="/my-bookings" className={navClass}>
                My Bookings
              </NavLink>
              <NavLink to="/account" className={navClass}>
                Account
              </NavLink>
            </>
          )}
          {isStaff && (
            <NavLink to="/admin" className={navClass}>
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-[#9c7e32]" />
                Admin Panel
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#d9ceb7] bg-white/80 text-xs font-semibold text-[#123524] hover:bg-[#f0eadc] transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full jetly-gold-btn text-xs font-semibold tracking-wide"
            >
              <UserIcon className="w-3.5 h-3.5" />
              Sign In / Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
