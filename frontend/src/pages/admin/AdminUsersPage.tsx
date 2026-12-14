import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { Skeleton } from '../../components/ui/skeleton';
import { adminApi } from '../../services/adminApi';
import { AdminUser } from '../../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [staffForm, setStaffForm] = useState({
    userId: '',
    password: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    isAdministrator: false,
    isClerk: true,
  });

  const loadUsers = () => {
    setLoading(true);
    adminApi
      .getUsers()
      .then(setUsers)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await adminApi.createStaffUser(staffForm);
      setStaffForm({
        userId: '',
        password: '',
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        isAdministrator: false,
        isClerk: true,
      });
      const msg = 'Staff account created.';
      setNotice(msg);
      toast.success(msg);
      loadUsers();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const toggleRole = async (u: AdminUser, role: 'Administrator' | 'Clerk') => {
    setError(null);
    const isAdmin = role === 'Administrator' ? !u.roles.includes('Administrator') : u.roles.includes('Administrator');
    const isClerk = role === 'Clerk' ? !u.roles.includes('Clerk') : u.roles.includes('Clerk');
    try {
      await adminApi.updateUserRoles(u.userId, { isAdministrator: isAdmin, isClerk });
      const msg = `Updated roles for ${u.userId}.`;
      setNotice(msg);
      toast.success(msg);
      loadUsers();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Role Tables Management</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">User Accounts &amp; Roles</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            <form onSubmit={handleCreateStaff} className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#103222]">Create Staff Account (Admin / Clerk)</h2>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="User ID"
                  value={staffForm.userId}
                  onChange={(e) => setStaffForm({ ...staffForm, userId: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
                <input
                  type="password"
                  placeholder="Password (min 6)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  minLength={6}
                  required
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="font-mono-num px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="First Name"
                  value={staffForm.firstName}
                  onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={staffForm.lastName}
                  onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 text-xs font-semibold">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={staffForm.isClerk}
                      onChange={(e) => setStaffForm({ ...staffForm, isClerk: e.target.checked })}
                    />
                    Reservation Clerk
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={staffForm.isAdministrator}
                      onChange={(e) => setStaffForm({ ...staffForm, isAdministrator: e.target.checked })}
                    />
                    Administrator
                  </label>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full jetly-gold-btn text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  Create Staff Account
                </button>
              </div>
            </form>

            <div className="jetly-card rounded-2xl p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold text-[#103222] mb-4">All User Accounts</h2>
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E6DEC8]/60" />
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E6DEC8]/60" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[660px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2 pr-3">User ID</th>
                        <th className="py-2 pr-3">Name &amp; Contact</th>
                        <th className="py-2 pr-3">Roles</th>
                        <th className="py-2 pr-3">SkyMiles</th>
                        <th className="py-2 text-right">Manage Staff Roles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAD9]">
                      {users.map((u) => (
                        <tr key={u.userId}>
                          <td className="py-3 pr-3 font-mono-num font-bold text-[#103222]">{u.userId}</td>
                          <td className="py-3 pr-3">
                            <div className="font-semibold">
                              {u.firstName} {u.lastName}
                            </div>
                            <div className="text-[11px] text-[#5C5B52]">
                              {u.email} &bull; <span className="font-mono-num">{u.phone}</span>
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="flex flex-wrap gap-1">
                              {u.roles.map((r) => (
                                <span
                                  key={r}
                                  className="px-2.5 py-0.5 rounded-full bg-[#F0EAD9] border border-[#DED4BA] text-[11px] font-semibold text-[#103222]"
                                >
                                  {r}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 pr-3 font-mono-num font-semibold text-[#9A7B2C]">
                            {u.skyMiles !== null && u.skyMiles !== undefined ? `${u.skyMiles.toLocaleString()} mi` : '-'}
                          </td>
                          <td className="py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleRole(u, 'Clerk')}
                              className="px-3 py-1 rounded-full border border-[#DED4BA] hover:bg-[#F0EAD9] font-semibold"
                            >
                              {u.roles.includes('Clerk') ? 'Remove Clerk' : 'Make Clerk'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleRole(u, 'Administrator')}
                              className="px-3 py-1 rounded-full border border-[#9A7B2C] text-[#7F631F] hover:bg-[#FAF0D7] font-semibold"
                            >
                              {u.roles.includes('Administrator') ? 'Remove Admin' : 'Make Admin'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
