/**
 * Administrator user directory for creating staff accounts and toggling Clerk/Administrator roles.
 */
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
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Role Tables Management</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">User Accounts and Roles</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            <form onSubmit={handleCreateStaff} className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Create Staff Account (Admin / Clerk)</h2>
              <div className="grid sm:grid-cols-3 gap-3.5">
                <input
                  type="text"
                  placeholder="User ID"
                  value={staffForm.userId}
                  onChange={(e) => setStaffForm({ ...staffForm, userId: e.target.value })}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
                <input
                  type="password"
                  placeholder="Password (min 6)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  minLength={6}
                  required
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="font-mono-num px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
                <input
                  type="text"
                  placeholder="First Name"
                  value={staffForm.firstName}
                  onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={staffForm.lastName}
                  onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-6 text-sm font-semibold text-[#2E3830]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffForm.isClerk}
                      onChange={(e) => setStaffForm({ ...staffForm, isClerk: e.target.checked })}
                      className="w-4 h-4 accent-[#0E2D1F]"
                    />
                    Reservation Clerk
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffForm.isAdministrator}
                      onChange={(e) => setStaffForm({ ...staffForm, isAdministrator: e.target.checked })}
                      className="w-4 h-4 accent-[#0E2D1F]"
                    />
                    Administrator
                  </label>
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Create Staff Account
                </button>
              </div>
            </form>

            <div className="jetly-card rounded-2xl p-6">
              <h2 className="font-display text-2xl font-bold text-[#0E2D1F] mb-4">All User Accounts</h2>
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[700px]">
                    <thead>
                      <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                        <th className="py-3 pr-3">User ID</th>
                        <th className="py-3 pr-3">Name and Contact</th>
                        <th className="py-3 pr-3">Roles</th>
                        <th className="py-3 pr-3">SkyMiles</th>
                        <th className="py-3 text-right">Manage Staff Roles</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DA]">
                      {users.map((u) => (
                        <tr key={u.userId}>
                          <td className="py-3.5 pr-3 font-mono-num font-bold text-[#0E2D1F]">{u.userId}</td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-[#0E2D1F]">
                              {u.firstName} {u.lastName}
                            </div>
                            <div className="text-xs text-[#4C534B]">
                              {u.email} &bull; <span className="font-mono-num">{u.phone}</span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex flex-wrap gap-1.5">
                              {u.roles.map((r) => (
                                <span
                                  key={r}
                                  className="px-2.5 py-0.5 rounded-full bg-[#EFE9DA] border border-[#D8CEB4] text-xs font-semibold text-[#0E2D1F]"
                                >
                                  {r}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3 font-mono-num font-semibold text-[#745815]">
                            {u.skyMiles !== null && u.skyMiles !== undefined ? `${u.skyMiles.toLocaleString()} mi` : '-'}
                          </td>
                          <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => toggleRole(u, 'Clerk')}
                              className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-[#D8CEB4] hover:bg-[#EFE9DA] text-xs sm:text-sm font-semibold"
                            >
                              {u.roles.includes('Clerk') ? 'Remove Clerk' : 'Make Clerk'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleRole(u, 'Administrator')}
                              className="px-3.5 py-1.5 min-h-[36px] rounded-full border border-[#745815] text-[#745815] hover:bg-[#FAF0D7] text-xs sm:text-sm font-semibold"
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
