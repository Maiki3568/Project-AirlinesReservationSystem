import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { adminApi } from '../../services/adminApi';
import { AdminUser } from '../../types';

export const AdminUsersPage: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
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
    adminApi
      .getUsers()
      .then(setUsers)
      .catch((err) => setError((err as Error).message));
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
      setNotice('Staff account created.');
      loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggleRole = async (u: AdminUser, role: 'Administrator' | 'Clerk') => {
    setError(null);
    const isAdmin = role === 'Administrator' ? !u.roles.includes('Administrator') : u.roles.includes('Administrator');
    const isClerk = role === 'Clerk' ? !u.roles.includes('Clerk') : u.roles.includes('Clerk');
    try {
      await adminApi.updateUserRoles(u.userId, { isAdministrator: isAdmin, isClerk });
      setNotice(`Updated roles for ${u.userId}.`);
      loadUsers();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Role Tables Management</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123524]">User Accounts &amp; Roles</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">

        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6">
            <form onSubmit={handleCreateStaff} className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#123524]">Create Staff Account (Admin / Clerk)</h2>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="User ID"
                  value={staffForm.userId}
                  onChange={(e) => setStaffForm({ ...staffForm, userId: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  required
                />
                <input
                  type="password"
                  placeholder="Password (min 6)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  minLength={6}
                  required
                />
                <input
                  type="text"
                  placeholder="Phone"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="First Name"
                  value={staffForm.firstName}
                  onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={staffForm.lastName}
                  onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                  required
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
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

            <div className="jetly-card rounded-2xl p-6">
              <h2 className="font-display text-xl font-bold text-[#123524] mb-4">All User Accounts</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ece5d5] text-[#6d6a61] uppercase">
                      <th className="py-2 pr-3">User ID</th>
                      <th className="py-2 pr-3">Name &amp; Contact</th>
                      <th className="py-2 pr-3">Roles</th>
                      <th className="py-2 pr-3">SkyMiles</th>
                      <th className="py-2 text-right">Manage Staff Roles</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2ecdf]">
                    {users.map((u) => (
                      <tr key={u.userId}>
                        <td className="py-3 pr-3 font-bold text-[#123524]">{u.userId}</td>
                        <td className="py-3 pr-3">
                          <div className="font-semibold">
                            {u.firstName} {u.lastName}
                          </div>
                          <div className="text-[11px] text-[#757268]">
                            {u.email} &bull; {u.phone}
                          </div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex flex-wrap gap-1">
                            {u.roles.map((r) => (
                              <span
                                key={r}
                                className="px-2.5 py-0.5 rounded-full bg-[#f4efe4] border border-[#dfd5be] text-[11px] font-semibold text-[#123524]"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 pr-3 font-semibold text-[#9c7e32]">
                          {u.skyMiles !== null && u.skyMiles !== undefined ? `${u.skyMiles.toLocaleString()} mi` : '-'}
                        </td>
                        <td className="py-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => toggleRole(u, 'Clerk')}
                            className="px-3 py-1 rounded-full border border-[#ded5c1] hover:bg-[#f4efe4] font-semibold"
                          >
                            {u.roles.includes('Clerk') ? 'Remove Clerk' : 'Make Clerk'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleRole(u, 'Administrator')}
                            className="px-3 py-1 rounded-full border border-[#b49642] text-[#8d7128] hover:bg-[#faf0d7] font-semibold"
                          >
                            {u.roles.includes('Administrator') ? 'Remove Admin' : 'Make Admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
