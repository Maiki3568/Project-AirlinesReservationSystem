import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Plane, Save } from 'lucide-react';
import { toast } from 'sonner';
import { AccountSidebar } from '../components/AccountSidebar';
import { StatusBadge } from '../components/StatusBadge';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { profileApi } from '../services/profileApi';
import { reservationApi } from '../services/reservationApi';
import { CustomerProfile, ReservationDetail } from '../types';
import { formatDateOnly, formatDateTime } from '../utils/formatters';

export const UserAccountPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [upcoming, setUpcoming] = useState<ReservationDetail[]>([]);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    sex: 'Male',
    age: 30,
    preferredCardNumber: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    profileApi
      .getProfile()
      .then((p) => {
        if (!active) return;
        setProfile(p);
        setForm({
          firstName: p.firstName || '',
          lastName: p.lastName || '',
          email: p.email || '',
          phone: p.phone || '',
          address: p.address || '',
          sex: p.sex || 'Male',
          age: p.age || 30,
          preferredCardNumber: p.preferredCardNumber || '',
        });
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    reservationApi
      .getMyReservations()
      .then((list) => {
        if (active) setUpcoming(list.filter((r) => r.status !== 'Cancelled').slice(0, 4));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!/^\d{12,19}$/.test(form.preferredCardNumber.replace(/\s+/g, ''))) {
      const msg = 'Preferred Credit Card Number must be 12 to 19 digits.';
      setError(msg);
      toast.error(msg);
      return;
    }
    setSaving(true);
    try {
      const updated = await profileApi.updateProfile({
        ...form,
        preferredCardNumber: form.preferredCardNumber.replace(/\s+/g, ''),
      });
      setProfile(updated);
      await refreshUser();
      const msg = 'Your profile has been updated successfully.';
      setMessage(msg);
      toast.success(msg);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const initials = `${profile?.firstName?.[0] || 'J'}${profile?.lastName?.[0] || ''}`.toUpperCase();

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Member Dashboard</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">My Jetly Account</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <AccountSidebar />

          <div className="flex-1 space-y-5">
            {loading ? (
              <Skeleton className="h-28 w-full rounded-2xl bg-[#E6DEC8]/60" />
            ) : (
              profile && (
                <div className="jetly-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-[#103222] text-[#E2C673] font-display text-xl font-bold flex items-center justify-center shadow-xs">
                      {initials}
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#103222]">
                        {profile.firstName} {profile.lastName}
                      </h2>
                      <p className="text-xs text-[#5C5B52]">
                        User ID: <strong className="font-mono-num text-[#103222]">{profile.userId}</strong> &bull; {profile.email}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 py-3.5 rounded-2xl bg-[#103222] text-[#FAF7F0] border border-[#D4B663]/35 flex items-center gap-3.5 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-[#1E4A35] flex items-center justify-center text-[#E2C673]">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-widest text-white/75">
                        SkyMiles Member Balance
                      </span>
                      <span className="font-mono-num text-2xl font-bold text-[#E2C673]">
                        {profile.skyMiles.toLocaleString()} <span className="text-xs font-semibold">mi</span>
                      </span>
                    </div>
                  </div>
                </div>
              )
            )}

            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#103222]">Upcoming Flights</h3>
                <Link to="/my-bookings" className="text-xs font-bold text-[#9A7B2C] hover:underline">
                  Manage All Bookings &rarr;
                </Link>
              </div>
              {upcoming.length === 0 ? (
                <p className="text-sm text-[#5C5B52]">No active bookings yet. Start searching for your next trip!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {upcoming.map((r) => {
                    const first = r.legs[0];
                    const last = r.legs[r.legs.length - 1];
                    return (
                      <div
                        key={r.reservationId}
                        className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0] p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#9A7B2C]">
                            <span className="font-mono-num">{r.confirmationNumber || r.blockingNumber}</span>
                            <StatusBadge status={r.status} />
                          </div>
                          <div className="font-bold text-sm text-[#103222] flex items-center gap-2">
                            <span>{first?.originCity}</span>
                            <Plane className="w-3.5 h-3.5 text-[#9A7B2C]" />
                            <span>{last?.destinationCity}</span>
                          </div>
                          {first && (
                            <p className="font-mono-num text-xs text-[#5C5B52]">
                              {first.flightNumber} &bull; {formatDateOnly(first.flightDate)} &bull;{' '}
                              {formatDateTime(first.originLocalDeparture)}
                            </p>
                          )}
                        </div>
                        <Link
                          to={`/my-bookings?code=${encodeURIComponent(r.confirmationNumber || r.blockingNumber || '')}`}
                          className="px-4 py-2 rounded-full jetly-gold-btn text-xs font-bold"
                        >
                          View Details
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-[#103222]">Update Profile</h3>

              {message && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {message}
                </div>
              )}
              {error && (
                <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-900">
                  {error}
                </div>
              )}

              <form onSubmit={handleSave} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">First Name</label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Last Name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Sex</label>
                  <select
                    value={form.sex}
                    onChange={(e) => setForm({ ...form, sex: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Age</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">Preferred Credit Card Number</label>
                  <input
                    type="text"
                    value={form.preferredCardNumber}
                    onChange={(e) => setForm({ ...form, preferredCardNumber: e.target.value })}
                    maxLength={19}
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                    required
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
