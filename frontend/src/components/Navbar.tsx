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
    `text-sm font-semibold tracking-wide transition-colors py-1.5 border-b-2 ${
      isActive
        ? 'text-[#745815] border-[#745815]'
        : 'text-[#183024] border-transparent hover:text-[#745815]'
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-4 py-3 rounded-xl text-base font-semibold transition-colors ${
      isActive
        ? 'bg-[#0E2D1F] text-[#FAF7F0]'
        : 'text-[#183024] hover:bg-[#EFE9DA]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#F7F4EC]/95 backdrop-blur-md border-b border-[#E4DCC6]">
      <div className="bg-[#EFE9DA]/90 border-b border-[#DFD5BC] text-xs text-[#4C534B]">
        <div className="jetly-page-container min-h-9 py-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-5 min-w-0">
            <span className="hidden sm:flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#745815] shrink-0" />
              <span>Jetly Aviation Terminal, Global Operations</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              <Mail className="w-3.5 h-3.5 text-[#745815]" />
              <span>concierge@jetly.com</span>
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isAuthenticated && user ? (
              <span className="font-medium text-[#0E2D1F] truncate max-w-[210px] sm:max-w-none">
                Signed in as <strong>{user.firstName} {user.lastName}</strong>{' '}
                <span className="hidden sm:inline text-[#4C534B]">({user.roles.join(', ')})</span>
              </span>
            ) : isGuest ? (
              <span className="font-semibold text-[#745815]">Browsing as Guest</span>
            ) : (
              <span className="hidden sm:inline">Welcome to Jetly Reservation System</span>
            )}
          </div>
        </div>
      </div>

      <div className="jetly-page-container h-16 sm:h-[70px] flex items-center justify-between gap-4">
        <Link to="/" onClick={closeMenu} className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-full bg-[#0E2D1F] flex items-center justify-center text-[#E5C97B] shadow-sm">
            <Plane className="w-5 h-5 -rotate-12 group-hover:rotate-0 transition-transform duration-200" />
          </div>
          <div>
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#0E2D1F]">Jetly</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#745815] -mt-1">
              Airlines Reservation
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 lg:gap-8" aria-label="Main navigation">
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
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#745815]" />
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
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full border border-[#D8CEB4] bg-white text-sm font-semibold text-[#0E2D1F] hover:bg-[#EFE9DA] transition-colors active:scale-[0.98]"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2 min-h-[40px] rounded-full jetly-gold-btn text-sm font-semibold tracking-wide"
            >
              <UserIcon className="w-4 h-4" />
              Sign In / Register
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#D8CEB4] bg-white text-[#0E2D1F] hover:bg-[#EFE9DA] transition-colors active:scale-[0.98]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E4DCC6] bg-[#FAF7F0] shadow-lg">
          <nav className="jetly-page-container py-3 space-y-1.5" aria-label="Mobile navigation">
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
                <Shield className="w-4 h-4 text-[#745815]" />
                Admin Panel
              </NavLink>
            )}
            <div className="pt-2 mt-2 border-t border-[#E4DCC6]">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#D8CEB4] bg-white text-base font-semibold text-[#0E2D1F]"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl jetly-gold-btn text-base font-semibold"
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
