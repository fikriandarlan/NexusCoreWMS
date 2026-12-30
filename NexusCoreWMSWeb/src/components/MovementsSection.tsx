import { ArrowDownLeft, ArrowUpRight, RefreshCw, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { MovementType, StockMovement } from '../types';
import { formatDateTime } from '../utils/format';

interface MovementsSectionProps {
  darkMode: boolean;
  movements: StockMovement[];
  movementFilter: string;
  onFilterChange: (val: string) => void;
  loading: boolean;
  onRefresh: () => void;
}

function renderMovementBadge(type: MovementType) {
  switch (type) {
    case 'IN':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
          <ArrowDownLeft className="h-3.5 w-3.5" /> IN
        </span>
      );
    case 'OUT':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-500">
          <ArrowUpRight className="h-3.5 w-3.5" /> OUT
        </span>
      );
    case 'ADJUSTMENT':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-500">
          <SlidersHorizontal className="h-3.5 w-3.5" /> OPNAME
        </span>
      );
    case 'RETURN':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-sky-500">
          <RotateCcw className="h-3.5 w-3.5" /> RETURN
        </span>
      );
  }
}

export default function MovementsSection({
  darkMode,
  movements,
  movementFilter,
  onFilterChange,
  loading,
  onRefresh,
}: MovementsSectionProps) {
  const cardCls = darkMode
    ? 'bg-slate-900/90 border-slate-800'
    : 'bg-white border-slate-200 shadow-sm';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkMode
    ? 'bg-slate-950 border-slate-700 text-slate-100'
    : 'bg-white border-slate-300 text-slate-900';

  return (
    <section className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Riwayat Mutasi Gudang (Stock Ledger)</h2>
          <p className={`text-xs ${mutedText}`}>Audit trail keluar-masuk, stock opname, dan retur barang.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={movementFilter}
            onChange={(e) => onFilterChange(e.target.value)}
            className={`rounded-xl border px-3 py-1.5 text-sm outline-none ${inputCls}`}
          >
            <option value="">Semua Tipe</option>
            <option value="IN">IN (Masuk)</option>
            <option value="OUT">OUT (Keluar)</option>
            <option value="ADJUSTMENT">ADJUSTMENT (Opname)</option>
            <option value="RETURN">RETURN (Retur)</option>
          </select>
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr
              className={`border-b text-xs uppercase ${
                darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
              }`}
            >
              <th className="py-3 pr-3">Waktu</th>
              <th className="py-3 pr-3">Produk</th>
              <th className="py-3 pr-3">Tipe</th>
              <th className="py-3 pr-3">Qty</th>
              <th className="py-3 pr-3">Stok Akhir</th>
              <th className="py-3 pr-3">Ref / Kondisi</th>
              <th className="py-3 pr-3">Catatan</th>
              <th className="py-3">Petugas</th>
            </tr>
          </thead>
          <tbody className={`divide-y ${darkMode ? 'divide-slate-800/70' : 'divide-slate-200'}`}>
            {movements.map((m) => (
              <tr key={m.id}>
                <td className={`py-3 pr-3 whitespace-nowrap text-xs ${mutedText}`}>{formatDateTime(m.created_at)}</td>
                <td className="py-3 pr-3">
                  <p className="font-semibold">{m.product_name}</p>
                  <p className={`font-mono text-xs ${mutedText}`}>{m.product_sku}</p>
                </td>
                <td className="py-3 pr-3">{renderMovementBadge(m.movement_type)}</td>
                <td className="py-3 pr-3 font-bold">{m.quantity}</td>
                <td className="py-3 pr-3 font-semibold">{m.stock_after}</td>
                <td className="py-3 pr-3 text-xs">
                  <div>{m.reference_no || '-'}</div>
                  <span className={m.condition === 'REJECT' ? 'text-rose-500 font-semibold' : 'text-emerald-500'}>
                    {m.condition}
                  </span>
                </td>
                <td className={`py-3 pr-3 text-xs ${mutedText}`}>{m.notes || '-'}</td>
                <td className="py-3 text-xs">{m.created_by_name || 'System'}</td>
              </tr>
            ))}
            {movements.length === 0 && (
              <tr>
                <td colSpan={8} className={`py-10 text-center text-sm ${mutedText}`}>
                  Belum ada riwayat mutasi stok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}