import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Mail, MapPin, Menu, Plane, Shield, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isGuest, isCustomer, isStaff, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    navigate('/', { replace: true });
    queueMicrotask(() => {
      logout();
    });
  };

  const closeMenu = () => setMobileMenuOpen(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-xs font-semibold tracking-wider uppercase transition-colors ${
      isActive
        ? 'text-[#9A7B2C] border-b-2 border-[#9A7B2C] pb-1'
        : 'text-[#1F3529] hover:text-[#9A7B2C]'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#103222] text-[#FAF7F0]'
        : 'text-[#1F3529] hover:bg-[#F0EAD9]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#F8F5EE]/92 backdrop-blur-md border-b border-[#E6DEC8]">
      <div className="bg-[#F0EAD9]/90 border-b border-[#E2D8C0] text-[11px] text-[#5C5B52]">
        <div className="jetly-page-container h-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-5 min-w-0">
            <span className="flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#9A7B2C] shrink-0" />
              <span className="truncate">Jetly Aviation Terminal, Global Operations</span>
            </span>
            <span className="hidden sm:flex items-center gap-1.5 shrink-0">
              <Mail className="w-3.5 h-3.5 text-[#9A7B2C]" />
              concierge@jetly.com
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated && user ? (
              <span className="font-medium text-[#103222] truncate max-w-[200px] sm:max-w-none">
                Signed in as <strong>{user.firstName} {user.lastName}</strong>{' '}
                <span className="hidden sm:inline">({user.roles.join(', ')})</span>
              </span>
            ) : isGuest ? (
              <span className="font-medium text-[#7F631F] truncate">
                Browsing as Guest
              </span>
            ) : (
              <span className="hidden sm:inline">Welcome to Jetly Reservation System</span>
            )}
          </div>
        </div>
      </div>

      <div className="jetly-page-container h-16 flex items-center justify-between gap-4">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 group shrink-0">
          <div className="w-9 h-9 rounded-full bg-[#103222] flex items-center justify-center text-[#D4B663] shadow-sm">
            <Plane className="w-5 h-5 -rotate-12 group-hover:rotate-0 transition-transform" />
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-[#103222]">Jetly</span>
            <span className="block text-[9px] uppercase tracking-[0.22em] text-[#9A7B2C] -mt-1">
              Airlines Reservation
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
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
                <Shield className="w-3.5 h-3.5 text-[#9A7B2C]" />
                Admin Panel
              </span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D9CEB7] bg-white/90 text-xs font-semibold text-[#103222] hover:bg-[#F0EAD9] transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2 rounded-full jetly-gold-btn text-xs font-semibold tracking-wide"
            >
              <UserIcon className="w-3.5 h-3.5" />
              Sign In / Register
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#D9CEB7] bg-white/90 text-[#103222] hover:bg-[#F0EAD9] transition"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E6DEC8] bg-[#FAF7F0] shadow-lg">
          <nav className="jetly-page-container py-3 space-y-1" aria-label="Mobile navigation">
            <NavLink to="/" end className={mobileNavClass} onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/booking" className={mobileNavClass} onClick={closeMenu}>
              Booking
            </NavLink>
            <NavLink to="/flight-details" className={mobileNavClass} onClick={closeMenu}>
              Flight Details
            </NavLink>
            {isCustomer && (
              <>
                <NavLink to="/my-bookings" className={mobileNavClass} onClick={closeMenu}>
                  My Bookings
                </NavLink>
                <NavLink to="/account" className={mobileNavClass} onClick={closeMenu}>
                  Account
                </NavLink>
              </>
            )}
            {isStaff && (
              <NavLink to="/admin" className={mobileNavClass} onClick={closeMenu}>
                <Shield className="w-4 h-4 text-[#C6A44C]" />
                Admin Panel
              </NavLink>
            )}
            <div className="pt-2 mt-2 border-t border-[#E6DEC8]">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D9CEB7] bg-white text-sm font-semibold text-[#103222]"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl jetly-gold-btn text-sm font-semibold"
                >
                  <UserIcon className="w-4 h-4" />
                  Sign In / Register
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
