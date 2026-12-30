import { useCallback, useEffect, useState } from 'react';
import { Eye, RefreshCw, X } from 'lucide-react';
import { api } from '../api';
import type { AuditLog } from '../types';

interface AuditLogPanelProps {
  token: string;
  darkMode: boolean;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const ACTION_OPTIONS = [
  '',
  'CREATE_USER',
  'RESET_PASSWORD',
  'TOGGLE_USER_STATUS',
  'DELETE_USER',
  'CREATE_PRODUCT',
  'UPDATE_PRODUCT',
  'DELETE_PRODUCT',
  'STOCK_MOVEMENT',
];

export default function AuditLogPanel({ token, darkMode, onNotify }: AuditLogPanelProps) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listAuditLogs(token, {
        action: actionFilter || undefined,
        limit: 100,
      });
      setLogs(res.data || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat audit log', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, actionFilter, onNotify]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const cardCls = darkMode
    ? 'border-[#2E2D3E] bg-[#181824] text-[#F1EFF8]'
    : 'border-[#E2E0EC] bg-white text-[#1B1B24]';
  const selectCls = darkMode
    ? 'border-[#353445] bg-[#12121B] text-[#F1EFF8]'
    : 'border-[#D1CFE0] bg-[#F8F7FC] text-[#1B1B24]';
  const theadCls = darkMode ? 'bg-[#12121B] text-[#9E9CB3]' : 'bg-[#F4F3FA] text-[#5E5C73]';
  const rowHover = darkMode ? 'hover:bg-[#201F2E]' : 'hover:bg-[#F9F8FD]';

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className={`rounded-xl border p-5 ${cardCls}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Audit Log & Jejak Aktivitas</h3>
          <p className={`text-xs ${darkMode ? 'text-[#9E9CB3]' : 'text-[#66647A]'}`}>
            Rekaman setiap perubahan akun, reset password, mutasi stok, dan master data (before → after).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className={`rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#5B4CE6] ${selectCls}`}
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt || 'ALL'} value={opt}>
                {opt || 'Semua Aksi'}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-inherit px-3 py-2 text-xs font-medium hover:opacity-80"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-inherit">
        <table className="w-full text-left text-sm">
          <thead className={`text-xs uppercase ${theadCls}`}>
            <tr>
              <th className="px-4 py-3">Waktu</th>
              <th className="px-4 py-3">Pelaku</th>
              <th className="px-4 py-3">Aksi</th>
              <th className="px-4 py-3">Entitas</th>
              <th className="px-4 py-3 text-right">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-inherit">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs opacity-70">
                  Memuat audit log...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-xs opacity-70">
                  Belum ada aktivitas tercatat.
                </td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l.id} className={rowHover}>
                  <td className="whitespace-nowrap px-4 py-3 text-xs opacity-85">{formatTime(l.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-medium">{l.user_name || '-'}</div>
                    <div className="text-[11px] opacity-65">{l.user_email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-md bg-[#5B4CE6]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#5B4CE6]">
                      {l.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-medium">{l.entity_type}</span>
                    {l.entity_id && <div className="font-mono text-[10px] opacity-60">{l.entity_id}</div>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(l)}
                      className="inline-flex items-center gap-1 rounded-md border border-inherit px-2.5 py-1 text-[11px] font-medium hover:bg-[#5B4CE6]/10 hover:text-[#5B4CE6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      JSON
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Detail JSON */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className={`w-full max-w-2xl rounded-xl border p-5 shadow-xl ${cardCls}`}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold">Detail Audit: {selected.action}</h4>
                <p className="text-xs opacity-70">
                  {selected.user_name} ({selected.user_email}) · {formatTime(selected.created_at)}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="opacity-60 hover:opacity-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <div className="mb-1 text-xs font-semibold opacity-80">Before Data</div>
                <pre className={`max-h-64 overflow-auto rounded-lg border p-3 font-mono text-[11px] ${selectCls}`}>
                  {selected.before_data ? JSON.stringify(selected.before_data, null, 2) : 'null'}
                </pre>
              </div>
              <div>
                <div className="mb-1 text-xs font-semibold opacity-80">After Data</div>
                <pre className={`max-h-64 overflow-auto rounded-lg border p-3 font-mono text-[11px] ${selectCls}`}>
                  {selected.after_data ? JSON.stringify(selected.after_data, null, 2) : 'null'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}