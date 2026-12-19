/**
 * Customer account overview displaying the SkyMiles membership balance/tier, upcoming flights, and profile editor.
 */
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
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Member Dashboard</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">My Jetly Account</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <AccountSidebar />

          <div className="flex-1 space-y-5">
            {loading ? (
              <Skeleton className="h-32 w-full rounded-2xl bg-[#E4DCC6]/60" />
            ) : (
              profile && (
                <div className="jetly-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-[#0E2D1F] text-[#E5C97B] font-display text-2xl font-bold flex items-center justify-center shadow-xs">
                      {initials}
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">
                        {profile.firstName} {profile.lastName}
                      </h2>
                      <p className="text-sm text-[#4C534B]">
                        User ID: <strong className="font-mono-num text-[#0E2D1F]">{profile.userId}</strong> &bull; {profile.email}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 py-4 rounded-2xl bg-gradient-to-br from-[#0E2D1F] via-[#143D2A] to-[#0A2217] text-[#FAF7F0] border border-[#D9BA63]/45 flex items-center gap-4 shadow-md">
                    <div className="w-11 h-11 rounded-xl bg-[#1E4A35] flex items-center justify-center text-[#E5C97B]">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs uppercase tracking-widest text-white/80 font-semibold">
                          SkyMiles Balance
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#E5C97B]/20 text-[#E5C97B] text-[11px] font-bold uppercase tracking-wider">
                          {profile.skyMiles >= 25000 ? 'Platinum' : profile.skyMiles >= 10000 ? 'Gold' : 'Silver'}
                        </span>
                      </div>
                      <span className="font-mono-num text-3xl font-bold text-[#E5C97B]">
                        {profile.skyMiles.toLocaleString()} <span className="text-sm font-semibold">mi</span>
                      </span>
                    </div>
                  </div>
                </div>
              )
            )}

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#0E2D1F]">Upcoming Flights</h3>
                <Link to="/my-bookings" className="text-sm font-bold text-[#745815] hover:underline">
                  Manage All Bookings →
                </Link>
              </div>
              {upcoming.length === 0 ? (
                <p className="text-sm text-[#4C534B]">No active bookings yet. Start searching for your next trip!</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {upcoming.map((r) => {
                    const first = r.legs[0];
                    const last = r.legs[r.legs.length - 1];
                    return (
                      <div
                        key={r.reservationId}
                        className="rounded-xl border border-[#E4DCC6] bg-[#FAF7F0] p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#745815]">
                            <span className="font-mono-num font-bold">{r.confirmationNumber || r.blockingNumber}</span>
                            <StatusBadge status={r.status} />
                          </div>
                          <div className="font-bold text-base text-[#0E2D1F] flex items-center gap-2">
                            <span>{first?.originCity}</span>
                            <Plane className="w-4 h-4 text-[#745815]" />
                            <span>{last?.destinationCity}</span>
                          </div>
                          {first && (
                            <p className="font-mono-num text-xs sm:text-sm text-[#4C534B]">
                              {first.flightNumber} &bull; {formatDateOnly(first.flightDate)} &bull;{' '}
                              {formatDateTime(first.originLocalDeparture)}
                            </p>
                          )}
                        </div>
                        <Link
                          to={`/my-bookings?code=${encodeURIComponent(r.confirmationNumber || r.blockingNumber || '')}`}
                          className="px-4 py-2.5 min-h-[40px] inline-flex items-center rounded-full jetly-gold-btn text-sm font-bold"
                        >
                          View Details
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-[#0E2D1F]">Update Profile</h3>

              {message && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {message}
                </div>
              )}
              {error && (
                <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-900">
                  {error}
                </div>
              )}

              <form onSubmit={handleSave} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">First Name</label>
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Last Name</label>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Phone Number</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Sex</label>
                  <select
                    value={form.sex}
                    onChange={(e) => setForm({ ...form, sex: e.target.value })}
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Age</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                    className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Saved Card Reference (Masked)</label>
                  <input
                    type="text"
                    value={form.preferredCardNumber}
                    onChange={(e) => setForm({ ...form, preferredCardNumber: e.target.value })}
                    maxLength={19}
                    placeholder="Masked reference"
                    className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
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
