import { useCallback, useEffect, useState } from 'react';
import { KeyRound, Plus, Power, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import { api } from '../api';
import type { User } from '../types';

interface UserManagementPanelProps {
  token: string;
  darkMode: boolean;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export default function UserManagementPanel({ token, darkMode, onNotify }: UserManagementPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listUsers(token);
      setUsers(res.data || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat daftar user', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onNotify]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createStaffUser(token, { full_name: fullName, email, password });
      onNotify('Akun staff berhasil dibuat', 'success');
      setShowCreate(false);
      setFullName('');
      setEmail('');
      setPassword('');
      loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat akun staff', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setSubmitting(true);
    try {
      await api.updateUserPassword(token, resetTarget.id, newPassword);
      onNotify(`Password untuk ${resetTarget.email} berhasil diperbarui`, 'success');
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah password', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (u: User) => {
    const nextStatus = !(u.is_active ?? true);
    try {
      await api.updateUserStatus(token, u.id, nextStatus);
      onNotify(`Akun ${u.email} ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}`, 'success');
      loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah status akun', 'error');
    }
  };

  const handleDelete = async (u: User) => {
    if (!window.confirm(`Hapus permanen akun staff "${u.full_name}" (${u.email})?`)) return;
    try {
      await api.deleteUser(token, u.id);
      onNotify(`Akun ${u.email} berhasil dihapus`, 'success');
      loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus akun', 'error');
    }
  };

  const cardCls = darkMode
    ? 'border-[#2E2D3E] bg-[#181824] text-[#F1EFF8]'
    : 'border-[#E2E0EC] bg-white text-[#1B1B24]';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#12121B] text-[#F1EFF8] placeholder-[#6E6C82]'
    : 'border-[#D1CFE0] bg-[#F8F7FC] text-[#1B1B24] placeholder-[#8A889E]';
  const theadCls = darkMode ? 'bg-[#12121B] text-[#9E9CB3]' : 'bg-[#F4F3FA] text-[#5E5C73]';
  const rowHover = darkMode ? 'hover:bg-[#201F2E]' : 'hover:bg-[#F9F8FD]';

  return (
    <div className={`rounded-xl border p-5 ${cardCls}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Manajemen Akun Pengguna</h3>
          <p className={`text-xs ${darkMode ? 'text-[#9E9CB3]' : 'text-[#66647A]'}`}>
            Registrasi publik ditutup. Hanya Super Admin yang dapat menambah, menonaktifkan, mereset password, atau menghapus akun staff.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#5B4CE6] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#4C3FD1]"
        >
          <UserPlus className="h-4 w-4" />
          Tambah Staff
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-inherit">
        <table className="w-full text-left text-sm">
          <thead className={`text-xs uppercase ${theadCls}`}>
            <tr>
              <th className="px-4 py-3">Nama Lengkap</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-inherit">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs opacity-70">
                  Memuat daftar akun...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs opacity-70">
                  Belum ada akun terdaftar.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isAdmin = u.role === 'admin';
                const active = u.is_active ?? true;
                return (
                  <tr key={u.id} className={rowHover}>
                    <td className="px-4 py-3 font-medium">{u.full_name}</td>
                    <td className="px-4 py-3 text-xs opacity-85">{u.email}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isAdmin
                            ? 'bg-indigo-500/15 text-indigo-500'
                            : 'bg-sky-500/15 text-sky-500'
                        }`}
                      >
                        {isAdmin && <ShieldCheck className="h-3 w-3" />}
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(u);
                            setNewPassword('');
                          }}
                          title="Reset Password"
                          className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-500 hover:bg-amber-500/20"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Reset PW
                        </button>
                        {!isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(u)}
                              title={active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                                active
                                  ? 'border-slate-500/30 bg-slate-500/10 text-slate-400 hover:bg-slate-500/20'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              {active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(u)}
                              title="Hapus Akun Staff"
                              className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-500 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Hapus
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Tambah Staff */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-md rounded-xl border p-5 shadow-xl ${cardCls}`}>
            <div className="mb-4 flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <Plus className="h-4 w-4 text-[#5B4CE6]" />
                Tambah Akun Staff Baru
              </h4>
              <button type="button" onClick={() => setShowCreate(false)} className="opacity-60 hover:opacity-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Nama Lengkap <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#5B4CE6] ${inputCls}`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Email <span className="text-rose-500">*</span></label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff2@nexuscore.com"
                  className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#5B4CE6] ${inputCls}`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Password Awal <span className="text-rose-500">*</span></label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#5B4CE6] ${inputCls}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-inherit px-3.5 py-2 text-xs font-medium hover:opacity-80"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-[#5B4CE6] px-4 py-2 text-xs font-medium text-white hover:bg-[#4C3FD1] disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Buat Akun Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-sm rounded-xl border p-5 shadow-xl ${cardCls}`}>
            <div className="mb-4 flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-semibold">
                <KeyRound className="h-4 w-4 text-amber-500" />
                Reset Password
              </h4>
              <button type="button" onClick={() => setResetTarget(null)} className="opacity-60 hover:opacity-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs opacity-80">
              Ubah password untuk akun <strong>{resetTarget.full_name}</strong> ({resetTarget.email}).
            </p>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Password Baru <span className="text-rose-500">*</span></label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[#5B4CE6] ${inputCls}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-inherit px-3.5 py-2 text-xs font-medium hover:opacity-80"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-medium text-white hover:bg-amber-600 disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}