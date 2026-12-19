/**
 * Combined login and customer registration page with pending guest booking restoration redirects.
 */
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, Plane, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { readPendingBooking } from '../utils/pendingBooking';

export const LoginRegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'register'>(() =>
    searchParams.get('tab') === 'register' ? 'register' : 'login'
  );
  const { login, register, continueAsGuest } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regForm, setRegForm] = useState({
    userId: '',
    password: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    sex: 'Male' as 'Male' | 'Female' | 'Other',
    age: 28,
    preferredCardNumber: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('tab') === 'register') {
      setMode('register');
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!loginId.trim() || !loginPassword) {
      setError('User ID / Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      const u = await login(loginId.trim(), loginPassword);
      const hasPendingBooking = Boolean(readPendingBooking());
      toast.success(`Welcome back, ${u.firstName} ${u.lastName}`);
      if (u.roles.includes('Administrator') || u.roles.includes('Clerk')) {
        navigate(redirectTo !== '/' ? redirectTo : '/admin');
      } else if (redirectTo === '/booking' || hasPendingBooking) {
        navigate('/booking', { replace: true });
      } else {
        navigate(redirectTo !== '/' ? redirectTo : '/my-bookings');
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!regForm.userId.trim() || regForm.password.length < 6) {
      setError('User ID is required and password must be at least 6 characters.');
      return;
    }
    if (regForm.age < 1 || regForm.age > 120) {
      setError('Age must be between 1 and 120.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        ...regForm,
        userId: regForm.userId.trim(),
        preferredCardNumber: regForm.preferredCardNumber.replace(/\D+/g, ''),
      });
      const hasPendingBooking = Boolean(readPendingBooking());
      toast.success('Account created! Your SkyMiles balance starts at 0.');
      if (redirectTo === '/booking' || hasPendingBooking) {
        navigate('/booking', { replace: true });
      } else {
        navigate(redirectTo !== '/' ? redirectTo : '/booking');
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = () => {
    continueAsGuest();
    toast.info('Continuing in Guest lookup mode.');
    navigate('/booking');
  };

  return (
    <div className="py-8 px-4 min-h-[calc(100vh-180px)] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-6xl w-full jetly-card rounded-3xl overflow-hidden grid md:grid-cols-12"
      >
        <div className="md:col-span-5 bg-[#0E2D1F] text-[#FAF7F0] p-7 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E4A35] text-[#E5C97B] text-xs font-bold uppercase tracking-wider">
              <Plane className="w-4 h-4" />
              Jetly Members Club
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Welcome Aboard <span className="text-[#E5C97B]">Jetly</span>
            </h1>
            <p className="text-[15px] text-white/85 leading-relaxed">
              Create your passenger profile once to unlock seamless ticket blocking, instant booking confirmation,
              rescheduling, and automatic SkyMiles accrual.
            </p>
            <ul className="space-y-3 text-[15px] text-white/95 pt-2">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5C97B] shrink-0" />
                Block seats free &gt;14 days before flight
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5C97B] shrink-0" />
                Earn SkyMiles on every confirmed mile
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#E5C97B] shrink-0" />
                Real-time ticket status and schedule alerts
              </li>
            </ul>
          </div>

          <div className="mt-8 rounded-2xl bg-[#FAF7F0] text-[#0E2D1F] p-4 shadow-md border border-[#E5C97B]/50">
            <div className="flex items-center justify-between text-xs font-bold text-[#745815] uppercase tracking-wider mb-1.5">
              <span>Jetly Boarding Pass</span>
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="flex items-center justify-between font-mono-num text-xl font-bold">
              <span>NYC</span>
              <Plane className="w-4 h-4 text-[#745815]" />
              <span>LHR</span>
            </div>
            <p className="text-xs text-[#4C534B] mt-2 leading-relaxed">
              Demo Accounts: <strong className="font-mono-num text-[#0E2D1F]">alexchen</strong> / Customer@123 &bull;{' '}
              <strong className="font-mono-num text-[#0E2D1F]">admin</strong> / Admin@123 &bull;{' '}
              <strong className="font-mono-num text-[#0E2D1F]">clerk1</strong> / Clerk@123
            </p>
          </div>
        </div>

        <div className="md:col-span-7 bg-white p-7 sm:p-10">
          <div className="flex border-b border-[#E4DCC6] mb-6" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`pb-3 px-5 text-base font-bold transition-colors border-b-2 ${
                mode === 'login'
                  ? 'border-[#745815] text-[#0E2D1F]'
                  : 'border-transparent text-[#5C5B52] hover:text-[#0E2D1F]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`pb-3 px-5 text-base font-bold transition-colors border-b-2 ${
                mode === 'register'
                  ? 'border-[#745815] text-[#0E2D1F]'
                  : 'border-transparent text-[#5C5B52] hover:text-[#0E2D1F]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div role="alert" className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-900">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Member Login</h2>
              <div>
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">User ID or Email</label>
                <input
                  type="text"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="e.g. alexchen or alex.chen@example.com"
                  className="w-full px-4 py-3 min-h-[46px] rounded-xl border border-[#D8CEB4] bg-[#FAF7F0]/50 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#745815]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-4 py-3 min-h-[46px] rounded-xl border border-[#D8CEB4] bg-[#FAF7F0]/50 text-[15px] pr-11 focus:outline-none focus:ring-2 focus:ring-[#745815]"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3.5 top-3.5 text-[#5C5B52] hover:text-[#0E2D1F]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 min-h-[46px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>

              <div className="pt-3 border-t border-[#EFE8D8] flex flex-col sm:flex-row items-center justify-between gap-3">
                <span className="text-sm text-[#4C534B]">
                  Only checking availability?
                </span>
                <button
                  type="button"
                  onClick={handleGuest}
                  className="px-5 py-2.5 min-h-[42px] rounded-full border border-[#D8CEB4] text-sm font-semibold text-[#0E2D1F] hover:bg-[#FAF4E4] transition-colors"
                >
                  Continue as Guest
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <h2 className="font-display text-2xl font-bold text-[#103222]">Customer Registration</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">User ID *</label>
                  <input
                    type="text"
                    value={regForm.userId}
                    onChange={(e) => setRegForm({ ...regForm, userId: e.target.value })}
                    placeholder="Max 30 characters"
                    maxLength={30}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Password *</label>
                  <input
                    type="password"
                    value={regForm.password}
                    onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                    placeholder="Min 6 characters"
                    minLength={6}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">First Name *</label>
                  <input
                    type="text"
                    value={regForm.firstName}
                    onChange={(e) => setRegForm({ ...regForm, firstName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Last Name *</label>
                  <input
                    type="text"
                    value={regForm.lastName}
                    onChange={(e) => setRegForm({ ...regForm, lastName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Email *</label>
                  <input
                    type="email"
                    value={regForm.email}
                    onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Phone *</label>
                  <input
                    type="text"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Address *</label>
                  <input
                    type="text"
                    value={regForm.address}
                    onChange={(e) => setRegForm({ ...regForm, address: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Sex *</label>
                  <select
                    value={regForm.sex}
                    onChange={(e) => setRegForm({ ...regForm, sex: e.target.value as 'Male' | 'Female' | 'Other' })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Age *</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={regForm.age}
                    onChange={(e) => setRegForm({ ...regForm, age: Number(e.target.value) })}
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">
                    Optional Card Reference (last 4 digits masked only — SkyMiles initializes to 0)
                  </label>
                  <input
                    type="text"
                    value={regForm.preferredCardNumber}
                    onChange={(e) => setRegForm({ ...regForm, preferredCardNumber: e.target.value })}
                    placeholder="Optional (never stored unmasked)"
                    maxLength={19}
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider"
              >
                {submitting ? 'Creating Account...' : 'Create Account (SkyMiles = 0)'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
