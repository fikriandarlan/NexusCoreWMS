import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Download,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { Product, StockMovement } from '../types';
import { formatDateTime, formatRupiah } from '../utils/format';

interface ReportsSectionProps {
  darkMode: boolean;
  products: Product[];
  movements: StockMovement[];
  loading: boolean;
  onRefresh: () => void;
}

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ReportsSection({
  darkMode,
  products,
  movements,
  loading,
  onRefresh,
}: ReportsSectionProps) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const innerBoxCls = darkMode ? 'bg-[#1B1B27]' : 'bg-[#F3F1FA]';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] focus:border-[#3525CD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';
  const borderRow = darkMode ? 'border-[#353445]' : 'border-[#E4E1EE]';

  // Filter mutasi berdasarkan rentang tanggal
  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      const d = new Date(m.created_at);
      if (dateFrom) {
        const from = new Date(`${dateFrom}T00:00:00`);
        if (d < from) return false;
      }
      if (dateTo) {
        const to = new Date(`${dateTo}T23:59:59.999`);
        if (d > to) return false;
      }
      return true;
    });
  }, [movements, dateFrom, dateTo]);

  // Ringkasan mutasi WMS (IN, OUT, ADJUSTMENT, RETURN GOOD vs REJECT)
  const movementSummary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let totalAdjCount = 0;
    let totalReturnGood = 0;
    let totalReturnReject = 0;

    filteredMovements.forEach((m) => {
      const qty = Math.abs(m.quantity ?? 0);
      if (m.movement_type === 'IN') totalIn += qty;
      else if (m.movement_type === 'OUT') totalOut += qty;
      else if (m.movement_type === 'ADJUSTMENT') totalAdjCount += 1;
      else if (m.movement_type === 'RETURN') {
        if (m.condition === 'REJECT') totalReturnReject += qty;
        else totalReturnGood += qty;
      }
    });

    return { totalIn, totalOut, totalAdjCount, totalReturnGood, totalReturnReject };
  }, [filteredMovements]);

  // Total Valuasi Stok & Breakdown per Kategori
  const { totalValuation, categoryBreakdown, locationBreakdown, lowStockItems } = useMemo(() => {
    let totalVal = 0;
    const catMap = new Map<string, { skuCount: number; units: number; value: number }>();
    const locMap = new Map<string, { skuCount: number; units: number; value: number }>();
    const lowItems: Product[] = [];

    products.forEach((p) => {
      const val = p.price * p.stock;
      totalVal += val;

      const catKey = p.category_name || 'Tanpa Kategori';
      const catCur = catMap.get(catKey) || { skuCount: 0, units: 0, value: 0 };
      catMap.set(catKey, {
        skuCount: catCur.skuCount + 1,
        units: catCur.units + p.stock,
        value: catCur.value + val,
      });

      const locKey = p.location || 'UNASSIGNED';
      const locCur = locMap.get(locKey) || { skuCount: 0, units: 0, value: 0 };
      locMap.set(locKey, {
        skuCount: locCur.skuCount + 1,
        units: locCur.units + p.stock,
        value: locCur.value + val,
      });

      if (p.stock <= (p.min_stock ?? 5)) {
        lowItems.push(p);
      }
    });

    return {
      totalValuation: totalVal,
      categoryBreakdown: Array.from(catMap.entries()).sort((a, b) => b[1].value - a[1].value),
      locationBreakdown: Array.from(locMap.entries()).sort((a, b) => a[0].localeCompare(b[0])),
      lowStockItems: lowItems.sort((a, b) => a.stock - b.stock),
    };
  }, [products]);

  const handleExportMovements = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCSV(
      `nexuscore-wms-mutasi-${today}.csv`,
      ['Waktu', 'SKU', 'Nama Produk', 'Tipe', 'Perubahan Qty', 'Stok Akhir', 'No Referensi', 'Kondisi', 'Catatan', 'Petugas'],
      filteredMovements.map((m) => [
        formatDateTime(m.created_at),
        m.product_sku || '',
        m.product_name || '',
        m.movement_type,
        m.quantity,
        m.stock_after,
        m.reference_no || '',
        m.condition || '',
        m.notes || '',
        m.created_by_name || '',
      ])
    );
  };

  const handleExportInventory = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCSV(
      `nexuscore-wms-valuasi-stok-${today}.csv`,
      ['SKU', 'Nama Produk', 'Kategori', 'Lokasi Rak', 'Stok', 'Min Stok', 'Status Stok', 'Harga Satuan', 'Total Nilai Aset'],
      products.map((p) => {
        const isLow = p.stock <= (p.min_stock ?? 5);
        return [
          p.sku,
          p.name,
          p.category_name || '',
          p.location || 'UNASSIGNED',
          p.stock,
          p.min_stock ?? 5,
          isLow ? 'LOW STOCK' : 'AMAN',
          p.price,
          p.price * p.stock,
        ];
      })
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Filter Tanggal + Export CSV */}
      <section className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className={`h-5 w-5 ${darkMode ? 'text-[#C3C0FF]' : 'text-[#3525CD]'}`} />
              <h1 className="font-headline text-[22px] font-bold">Laporan & Analitik Gudang</h1>
            </div>
            <p className={`mt-1 text-xs ${mutedText}`}>
              Ringkasan valuasi stok, pergerakan barang (IN / OUT / ADJUSTMENT / RETURN), dan daftar prioritas restock.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportInventory}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                darkMode
                  ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
                  : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] hover:bg-[#ECE9F6]'
              }`}
            >
              <Download className="h-4 w-4" />
              Export CSV Stok
            </button>
            <button
              type="button"
              onClick={handleExportMovements}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              Export CSV Mutasi
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                darkMode
                  ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
                  : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] hover:bg-[#ECE9F6]'
              }`}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filter Rentang Tanggal */}
        <div className={`flex flex-wrap items-end gap-3 rounded-xl p-4 ${innerBoxCls}`}>
          <div className="flex flex-col gap-1">
            <label htmlFor="report-date-from" className={`text-xs font-medium ${mutedText}`}>
              Dari Tanggal
            </label>
            <input
              id="report-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={`rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="report-date-to" className={`text-xs font-medium ${mutedText}`}>
              Sampai Tanggal
            </label>
            <input
              id="report-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={`rounded-lg border px-3 py-1.5 text-sm outline-none ${inputCls}`}
            />
          </div>
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${inputCls}`}
            >
              Reset Filter
            </button>
          )}
          <span className={`ml-auto text-xs ${mutedText}`}>
            Menampilkan <strong className={darkMode ? 'text-[#E4E1EE]' : 'text-[#1B1B24]'}>{filteredMovements.length}</strong> transaksi mutasi
          </span>
        </div>
      </section>

      {/* Ringkasan Mutasi (IN / OUT / ADJUSTMENT / RETURN) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Total Barang Masuk (IN)</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-[#064E3B] text-[#A7F3D0]' : 'bg-[#D1FAE5] text-[#065F46]'}`}>
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{movementSummary.totalIn} unit</p>
          <span className={`text-xs ${mutedText}`}>Penerimaan supplier</span>
        </article>

        <article className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Total Barang Keluar (OUT)</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-[#881337] text-[#FFE4E6]' : 'bg-[#FFE4E6] text-[#9F1239]'}`}>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{movementSummary.totalOut} unit</p>
          <span className={`text-xs ${mutedText}`}>Pengiriman / DO</span>
        </article>

        <article className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Stock Opname (ADJUSTMENT)</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-[#413F82] text-[#E2DFFF]' : 'bg-[#E2DFFF] text-[#2A276A]'}`}>
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{movementSummary.totalAdjCount} kali</p>
          <span className={`text-xs ${mutedText}`}>Penyesuaian fisik vs sistem</span>
        </article>

        <article className={`flex flex-col justify-between gap-3 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Retur (GOOD / REJECT)</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${darkMode ? 'bg-[#78350F] text-[#FDE68A]' : 'bg-[#FEF3C7] text-[#92400E]'}`}>
              <RotateCcw className="h-4 w-4" />
            </div>
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">
            {movementSummary.totalReturnGood} / {movementSummary.totalReturnReject}
          </p>
          <span className={`text-xs ${mutedText}`}>Restock vs Rusak (tanpa tambah stok)</span>
        </article>
      </section>

      {/* Valuasi Stok per Kategori & Lokasi Rak */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <article className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-lg font-semibold">Valuasi Stok per Kategori</h2>
              <p className={`text-xs ${mutedText}`}>Total nilai inventaris aktif di gudang</p>
            </div>
            <div className="text-right">
              <p className={`text-[11px] font-medium ${mutedText}`}>TOTAL ASET</p>
              <p className={`font-headline text-base font-bold tabular-nums ${darkMode ? 'text-[#10B981]' : 'text-[#047857]'}`}>
                {formatRupiah(totalValuation)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={`border-b text-xs uppercase ${borderRow} ${mutedText}`}>
                  <th className="py-2 pr-4">Kategori</th>
                  <th className="py-2 px-2 text-right">SKU</th>
                  <th className="py-2 px-2 text-right">Unit</th>
                  <th className="py-2 pl-4 text-right">Nilai Stok</th>
                </tr>
              </thead>
              <tbody>
                {categoryBreakdown.map(([cat, data]) => (
                  <tr key={cat} className={`border-b last:border-b-0 ${borderRow}`}>
                    <td className="py-3 pr-4 font-medium">{cat}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{data.skuCount}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{data.units}</td>
                    <td className="py-3 pl-4 text-right font-semibold tabular-nums">
                      {formatRupiah(data.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
          <div>
            <h2 className="font-headline text-lg font-semibold">Distribusi per Lokasi Rak/Bin</h2>
            <p className={`text-xs ${mutedText}`}>Posisi fisik penyimpanan barang di gudang</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={`border-b text-xs uppercase ${borderRow} ${mutedText}`}>
                  <th className="py-2 pr-4">Lokasi</th>
                  <th className="py-2 px-2 text-right">SKU</th>
                  <th className="py-2 px-2 text-right">Unit</th>
                  <th className="py-2 pl-4 text-right">Nilai Stok</th>
                </tr>
              </thead>
              <tbody>
                {locationBreakdown.map(([loc, data]) => (
                  <tr key={loc} className={`border-b last:border-b-0 ${borderRow}`}>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-xs font-medium ${innerBoxCls}`}>
                        <MapPin className="h-3 w-3" />
                        {loc}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums">{data.skuCount}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{data.units}</td>
                    <td className="py-3 pl-4 text-right font-semibold tabular-nums">
                      {formatRupiah(data.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      {/* Daftar Low Stock / Prioritas Restock */}
      <section className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className={`h-5 w-5 ${darkMode ? 'text-[#F59E0B]' : 'text-[#B45309]'}`} />
            <div>
              <h2 className="font-headline text-lg font-semibold">Daftar Low Stock (Prioritas Restock)</h2>
              <p className={`text-xs ${mutedText}`}>Produk dengan stok saat ini ≤ batas minimum stok (min_stock)</p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              lowStockItems.length > 0
                ? darkMode
                  ? 'bg-[#881337] text-[#FFE4E6]'
                  : 'bg-[#FFE4E6] text-[#9F1239]'
                : darkMode
                ? 'bg-[#064E3B] text-[#A7F3D0]'
                : 'bg-[#D1FAE5] text-[#065F46]'
            }`}
          >
            {lowStockItems.length > 0 ? `${lowStockItems.length} SKU perlu restock` : 'Semua stok aman'}
          </span>
        </div>

        {lowStockItems.length === 0 ? (
          <div className={`flex items-center justify-center gap-2 rounded-xl p-6 text-sm ${innerBoxCls} ${mutedText}`}>
            <Package className="h-4 w-4" />
            Tidak ada produk di bawah batas minimum stok saat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={`border-b text-xs uppercase ${borderRow} ${mutedText}`}>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 px-2">Nama Produk</th>
                  <th className="py-2 px-2">Lokasi</th>
                  <th className="py-2 px-2 text-right">Stok</th>
                  <th className="py-2 pl-4 text-right">Min Stok</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.map((p) => (
                  <tr key={p.id} className={`border-b last:border-b-0 ${borderRow}`}>
                    <td className="py-3 pr-4 font-mono text-xs">{p.sku}</td>
                    <td className="py-3 px-2 font-medium">{p.name}</td>
                    <td className="py-3 px-2 font-mono text-xs">{p.location || 'UNASSIGNED'}</td>
                    <td className={`py-3 px-2 text-right font-bold tabular-nums ${darkMode ? 'text-[#FB7185]' : 'text-[#BE123C]'}`}>
                      {p.stock}
                    </td>
                    <td className="py-3 pl-4 text-right tabular-nums">{p.min_stock ?? 5}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}