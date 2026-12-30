import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CheckSquare,
  Download,
  FileText,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { Product, StockMovement } from '../types';
import { formatRupiah } from '../utils/format';

interface ReportsSectionProps {
  darkMode: boolean;
  products: Product[];
  movements: StockMovement[];
  loading: boolean;
  onRefresh: () => void;
}

type ReportType = 'ALL_MOVEMENTS' | 'IN' | 'OUT' | 'ADJUSTMENT' | 'RETURN' | 'STOCK_POSITION';
type ReturnFilter = 'ALL' | 'GOOD' | 'REJECT';

interface ColumnDef {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

const MOVEMENT_COLUMNS: ColumnDef[] = [
  { key: 'date', label: 'Tanggal & Waktu' },
  { key: 'sku', label: 'SKU' },
  { key: 'product', label: 'Nama Produk' },
  { key: 'type', label: 'Tipe' },
  { key: 'qty', label: 'Qty', align: 'right' },
  { key: 'stock_after', label: 'Stok Akhir', align: 'right' },
  { key: 'reference', label: 'No. Referensi' },
  { key: 'notes', label: 'Catatan' },
];

const STOCK_COLUMNS: ColumnDef[] = [
  { key: 'sku', label: 'SKU' },
  { key: 'product', label: 'Nama Produk' },
  { key: 'category', label: 'Kategori' },
  { key: 'location', label: 'Rak' },
  { key: 'stock', label: 'Stok', align: 'right' },
  { key: 'min_stock', label: 'Min Stok', align: 'right' },
  { key: 'price', label: 'Harga Satuan', align: 'right' },
  { key: 'value', label: 'Total Nilai', align: 'right' },
];

const REPORT_LABELS: Record<ReportType, string> = {
  ALL_MOVEMENTS: 'Semua Mutasi Stok',
  IN: 'Laporan Barang Masuk (IN)',
  OUT: 'Laporan Barang Keluar (OUT)',
  ADJUSTMENT: 'Laporan Stock Opname (ADJUSTMENT)',
  RETURN: 'Laporan Barang Retur (RETURN)',
  STOCK_POSITION: 'Laporan Posisi Stok & Valuasi',
};

function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatDateTime(iso?: string) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDateInputString(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function ReportsSection({
  darkMode,
  products,
  movements,
  loading,
  onRefresh,
}: ReportsSectionProps) {
  const [reportType, setReportType] = useState<ReportType>('ALL_MOVEMENTS');
  const [returnFilter, setReturnFilter] = useState<ReturnFilter>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  const [selectedMovCols, setSelectedMovCols] = useState<string[]>(MOVEMENT_COLUMNS.map((c) => c.key));
  const [selectedStockCols, setSelectedStockCols] = useState<string[]>(STOCK_COLUMNS.map((c) => c.key));

  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const subBarCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27]'
    : 'border-[#C7C4D8] bg-[#F3F1FA]';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] placeholder:text-[#B4B2C4] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-white text-[#1B1B24] placeholder:text-[#464555] focus:border-[#3525CD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';
  const borderRow = darkMode ? 'border-[#353445]' : 'border-[#C7C4D8]';

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category_name) set.add(p.category_name);
    });
    return Array.from(set).sort();
  }, [products]);

  const locations = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.location) set.add(p.location);
    });
    return Array.from(set).sort();
  }, [products]);

  const applyQuickDate = (preset: 'today' | '7d' | 'month' | 'all') => {
    const now = new Date();
    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
      return;
    }
    if (preset === 'today') {
      const today = getDateInputString(now);
      setDateFrom(today);
      setDateTo(today);
      return;
    }
    if (preset === '7d') {
      const past = new Date(now);
      past.setDate(now.getDate() - 6);
      setDateFrom(getDateInputString(past));
      setDateTo(getDateInputString(now));
      return;
    }
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    setDateFrom(getDateInputString(first));
    setDateTo(getDateInputString(now));
  };

  // Filtered Movements
  const filteredMovements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    return movements.filter((m) => {
      const prod = productMap.get(m.product_id);
      if (reportType !== 'ALL_MOVEMENTS' && reportType !== 'STOCK_POSITION' && m.movement_type !== reportType) {
        return false;
      }
      if (reportType === 'RETURN' && returnFilter !== 'ALL') {
        const cond = ((m as unknown as { condition?: string }).condition || '').toUpperCase();
        const refNotes = `${m.reference_no || ''} ${m.notes || ''}`.toUpperCase();
        const isReject = cond === 'REJECT' || refNotes.includes('REJECT') || refNotes.includes('RUSAK');
        if (returnFilter === 'REJECT' && !isReject) return false;
        if (returnFilter === 'GOOD' && isReject) return false;
      }
      if (selectedCategory !== 'all' && (prod?.category_name || '') !== selectedCategory) {
        return false;
      }
      if (selectedLocation !== 'all' && (prod?.location || '') !== selectedLocation) {
        return false;
      }
      if (fromTime || toTime) {
        const t = new Date(m.created_at).getTime();
        if (fromTime && t < fromTime) return false;
        if (toTime && t > toTime) return false;
      }
      if (q) {
        const sku = (m.product_sku || prod?.sku || '').toLowerCase();
        const name = (m.product_name || prod?.name || '').toLowerCase();
        const ref = (m.reference_no || '').toLowerCase();
        const notes = (m.notes || '').toLowerCase();
        if (!sku.includes(q) && !name.includes(q) && !ref.includes(q) && !notes.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [movements, productMap, reportType, returnFilter, selectedCategory, selectedLocation, dateFrom, dateTo, searchQuery]);

  // Filtered Products (for Stock Position report)
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && (p.category_name || '') !== selectedCategory) return false;
      if (selectedLocation !== 'all' && (p.location || '') !== selectedLocation) return false;
      if (q) {
        if (
          !p.sku.toLowerCase().includes(q) &&
          !p.name.toLowerCase().includes(q) &&
          !(p.location || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [products, selectedCategory, selectedLocation, searchQuery]);

  // KPI Metrics (from filtered movements)
  const metrics = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    let totalAdj = 0;
    let retGood = 0;
    let retReject = 0;

    filteredMovements.forEach((m) => {
      const qty = Math.abs(m.quantity ?? (m as unknown as { quantity_change?: number }).quantity_change ?? 0);
      if (m.movement_type === 'IN') totalIn += qty;
      else if (m.movement_type === 'OUT') totalOut += qty;
      else if (m.movement_type === 'ADJUSTMENT') totalAdj += 1;
      else if (m.movement_type === 'RETURN') {
        const cond = ((m as unknown as { condition?: string }).condition || '').toUpperCase();
        const txt = `${m.reference_no || ''} ${m.notes || ''}`.toUpperCase();
        if (cond === 'REJECT' || txt.includes('REJECT') || txt.includes('RUSAK')) retReject += qty;
        else retGood += qty;
      }
    });

    const totalAsset = filteredProducts.reduce((acc, p) => acc + p.stock * p.price, 0);
    return { totalIn, totalOut, totalAdj, retGood, retReject, totalAsset };
  }, [filteredMovements, filteredProducts]);

  // Active columns & toggle helper
  const isStockMode = reportType === 'STOCK_POSITION';
  const allColumns = isStockMode ? STOCK_COLUMNS : MOVEMENT_COLUMNS;
  const activeColKeys = isStockMode ? selectedStockCols : selectedMovCols;
  const visibleColumns = allColumns.filter((c) => activeColKeys.includes(c.key));

  const toggleColumn = (key: string) => {
    const updater = isStockMode ? setSelectedStockCols : setSelectedMovCols;
    updater((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  // Row data serializer
  const tableRows = useMemo(() => {
    if (isStockMode) {
      return filteredProducts.map((p) => ({
        sku: p.sku,
        product: p.name,
        category: p.category_name || 'Tanpa Kategori',
        location: p.location || 'UNASSIGNED',
        stock: p.stock,
        min_stock: p.min_stock ?? 0,
        price: formatRupiah(p.price),
        value: formatRupiah(p.stock * p.price),
      })) as Record<string, string | number>[];
    }
    return filteredMovements.map((m) => {
      const prod = productMap.get(m.product_id);
      const qty = m.quantity ?? (m as unknown as { quantity_change?: number }).quantity_change ?? 0;
      return {
        date: formatDateTime(m.created_at),
        sku: m.product_sku || prod?.sku || '-',
        product: m.product_name || prod?.name || '-',
        type: m.movement_type,
        qty,
        stock_after: m.stock_after,
        reference: m.reference_no || '-',
        notes: m.notes || '-',
      };
    }) as Record<string, string | number>[];
  }, [isStockMode, filteredProducts, filteredMovements, productMap]);

  const handleExportCSV = () => {
    const headers = visibleColumns.map((c) => c.label);
    const rows = tableRows.map((row) => visibleColumns.map((c) => row[c.key] ?? ''));
    const stamp = getDateInputString(new Date());
    downloadCSV(`nexuscore-wms-${reportType.toLowerCase()}-${stamp}.csv`, headers, rows);
  };

  const handleExportPDF = () => {
    const win = window.open('', '_blank', 'width=1024,height=768');
    if (!win) {
      alert('Popup diblokir oleh browser. Izinkan popup untuk mencetak/menyimpan PDF.');
      return;
    }

    const periodText =
      dateFrom || dateTo
        ? `${dateFrom || 'Awal'} s/d ${dateTo || 'Sekarang'}`
        : 'Semua Periode';
    const filterInfo = [
      selectedCategory !== 'all' ? `Kategori: ${selectedCategory}` : null,
      selectedLocation !== 'all' ? `Rak: ${selectedLocation}` : null,
      reportType === 'RETURN' && returnFilter !== 'ALL' ? `Kondisi: ${returnFilter}` : null,
      searchQuery.trim() ? `Pencarian: "${searchQuery.trim()}"` : null,
    ]
      .filter(Boolean)
      .join(' • ');

    const thHtml = visibleColumns
      .map(
        (c) =>
          `<th style="padding:8px 10px;border:1px solid #d1d5db;background:#f3f4f6;text-align:${
            c.align === 'right' ? 'right' : 'left'
          };font-size:11px;text-transform:uppercase;">${c.label}</th>`
      )
      .join('');

    const tbodyHtml = tableRows.length
      ? tableRows
          .map((row) => {
            const tds = visibleColumns
              .map(
                (c) =>
                  `<td style="padding:7px 10px;border:1px solid #e5e7eb;text-align:${
                    c.align === 'right' ? 'right' : 'left'
                  };font-size:11px;">${String(row[c.key] ?? '-')}</td>`
              )
              .join('');
            return `<tr>${tds}</tr>`;
          })
          .join('')
      : `<tr><td colspan="${visibleColumns.length}" style="padding:16px;text-align:center;color:#6b7280;">Tidak ada data untuk filter ini</td></tr>`;

    const summaryHtml = isStockMode
      ? `<div><strong>Total SKU:</strong> ${filteredProducts.length}</div><div><strong>Total Nilai Aset:</strong> ${formatRupiah(metrics.totalAsset)}</div>`
      : `<div><strong>Total Masuk (IN):</strong> ${metrics.totalIn} unit</div><div><strong>Total Keluar (OUT):</strong> ${metrics.totalOut} unit</div><div><strong>Opname:</strong> ${metrics.totalAdj} kali</div><div><strong>Retur GOOD/REJECT:</strong> ${metrics.retGood} / ${metrics.retReject}</div>`;

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${REPORT_LABELS[reportType]} - NexusCore WMS</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111827; padding: 24px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #4F46E5; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { font-size: 20px; font-weight: 700; color: #3525CD; }
    .sub { font-size: 12px; color: #6b7280; }
    .meta { font-size: 12px; margin-bottom: 12px; line-height: 1.6; }
    .summary { display: flex; flex-wrap: wrap; gap: 16px; padding: 10px 14px; background: #f3f1fa; border-radius: 8px; margin-bottom: 16px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; }
    .footer { margin-top: 20px; font-size: 10px; color: #6b7280; display: flex; justify-content: space-between; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">NexusCore WMS</div>
      <div class="sub">Warehouse Management System • Laporan Resmi</div>
    </div>
    <div style="text-align:right">
      <div style="font-weight:700;font-size:15px;">${REPORT_LABELS[reportType]}</div>
      <div class="sub">Dicetak: ${formatDateTime(new Date().toISOString())}</div>
    </div>
  </div>
  <div class="meta">
    <div><strong>Periode:</strong> ${periodText}</div>
    ${filterInfo ? `<div><strong>Filter Aktif:</strong> ${filterInfo}</div>` : ''}
    <div><strong>Jumlah Baris:</strong> ${tableRows.length} data</div>
  </div>
  <div class="summary">${summaryHtml}</div>
  <table>
    <thead><tr>${thHtml}</tr></thead>
    <tbody>${tbodyHtml}</tbody>
  </table>
  <div class="footer">
    <span>NexusCore WMS Report Generator</span>
    <span>Gunakan "Save as PDF" pada dialog cetak browser</span>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const reportTabs: { key: ReportType; label: string }[] = [
    { key: 'ALL_MOVEMENTS', label: 'Semua Mutasi' },
    { key: 'IN', label: 'Barang Masuk' },
    { key: 'OUT', label: 'Barang Keluar' },
    { key: 'ADJUSTMENT', label: 'Stock Opname' },
    { key: 'RETURN', label: 'Retur' },
    { key: 'STOCK_POSITION', label: 'Posisi Stok & Valuasi' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Export Controls */}
      <section className={`rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                darkMode
                  ? 'bg-[#413F82] text-[#E2DFFF]'
                  : 'bg-[#E2DFFF] text-[#2A276A]'
              }`}
            >
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-headline text-xl font-bold">
                Laporan & Analitik Gudang
              </h1>
              <p className={`text-xs ${mutedText}`}>
                Atur jenis laporan, filter periode/kategori/rak, pilih kolom, lalu export ke CSV atau PDF.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                darkMode
                  ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
                  : 'border-[#C7C4D8] bg-white text-[#1B1B24] hover:bg-[#F3F1FA]'
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90"
            >
              <FileText className="h-3.5 w-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                darkMode
                  ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
                  : 'border-[#C7C4D8] bg-white text-[#1B1B24] hover:bg-[#F3F1FA]'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Report Type Selector */}
        <div className="mt-5 flex flex-wrap gap-2">
          {reportTabs.map((t) => {
            const active = reportType === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setReportType(t.key)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-[#DAD7FF]'
                    : darkMode
                    ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4] hover:text-[#E4E1EE]'
                    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555] hover:text-[#1B1B24]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Filters Panel */}
        <div className={`mt-4 flex flex-col gap-3 rounded-xl border p-4 ${subBarCls}`}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
            {!isStockMode && (
              <>
                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedText}`}>Dari Tanggal</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${inputCls}`}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedText}`}>Sampai Tanggal</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${inputCls}`}
                  />
                </div>
              </>
            )}

            <div className="flex flex-col gap-1">
              <label className={`text-[11px] font-semibold ${mutedText}`}>Kategori</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${inputCls}`}
              >
                <option value="all">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className={`text-[11px] font-semibold ${mutedText}`}>Lokasi Rak</label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className={`rounded-lg border px-3 py-1.5 text-xs outline-none ${inputCls}`}
              >
                <option value="all">Semua Rak</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className={`text-[11px] font-semibold ${mutedText}`}>Cari Data</label>
              <div className="relative flex items-center">
                <Search className={`pointer-events-none absolute left-2.5 h-3.5 w-3.5 ${mutedText}`} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="SKU, produk, ref..."
                  className={`w-full rounded-lg border py-1.5 pl-8 pr-3 text-xs outline-none ${inputCls}`}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {!isStockMode && (
                <>
                  <span className={`mr-1 inline-flex items-center gap-1 text-[11px] font-medium ${mutedText}`}>
                    <Filter className="h-3 w-3" /> Cepat:
                  </span>
                  {(['today', '7d', 'month', 'all'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyQuickDate(preset)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        darkMode
                          ? 'border-[#353445] bg-[#161520] text-[#B4B2C4] hover:text-[#E4E1EE]'
                          : 'border-[#C7C4D8] bg-white text-[#464555] hover:text-[#1B1B24]'
                      }`}
                    >
                      {preset === 'today' ? 'Hari Ini' : preset === '7d' ? '7 Hari' : preset === 'month' ? 'Bulan Ini' : 'Semua'}
                    </button>
                  ))}
                </>
              )}

              {reportType === 'RETURN' && (
                <div className="ml-2 flex items-center gap-1.5">
                  <span className={`text-[11px] font-medium ${mutedText}`}>Kondisi:</span>
                  {(['ALL', 'GOOD', 'REJECT'] as ReturnFilter[]).map((rf) => (
                    <button
                      key={rf}
                      type="button"
                      onClick={() => setReturnFilter(rf)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        returnFilter === rf
                          ? 'border-[#4F46E5] bg-[#4F46E5] text-[#DAD7FF]'
                          : darkMode
                          ? 'border-[#353445] bg-[#161520] text-[#B4B2C4]'
                          : 'border-[#C7C4D8] bg-white text-[#464555]'
                      }`}
                    >
                      {rf}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowColumnPicker((v) => !v)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  darkMode ? 'text-[#C3C0FF]' : 'text-[#3525CD]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Atur Kolom ({visibleColumns.length}/{allColumns.length})
              </button>
              <span className={`text-xs ${mutedText}`}>
                Menampilkan <strong className={darkMode ? 'text-[#E4E1EE]' : 'text-[#1B1B24]'}>{tableRows.length}</strong> data
              </span>
            </div>
          </div>

          {showColumnPicker && (
            <div className={`flex flex-wrap gap-3 border-t pt-3 ${borderRow}`}>
              {allColumns.map((col) => {
                const checked = activeColKeys.includes(col.key);
                return (
                  <label
                    key={col.key}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleColumn(col.key)}
                      className="h-3.5 w-3.5 rounded border-[#C7C4D8] text-[#4F46E5]"
                    />
                    <CheckSquare className={`h-3.5 w-3.5 ${checked ? 'text-[#4F46E5]' : mutedText}`} />
                    <span>{col.label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`flex flex-col justify-between gap-2 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Total Barang Masuk (IN)</span>
            <ArrowDownLeft className="h-4 w-4 text-[#047857] dark:text-[#10B981]" />
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{metrics.totalIn} unit</p>
        </div>

        <div className={`flex flex-col justify-between gap-2 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Total Barang Keluar (OUT)</span>
            <ArrowUpRight className="h-4 w-4 text-[#BE123C] dark:text-[#FB7185]" />
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{metrics.totalOut} unit</p>
        </div>

        <div className={`flex flex-col justify-between gap-2 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>Stock Opname</span>
            <SlidersHorizontal className="h-4 w-4 text-[#3525CD] dark:text-[#C3C0FF]" />
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">{metrics.totalAdj} kali</p>
        </div>

        <div className={`flex flex-col justify-between gap-2 rounded-2xl border p-5 ${cardCls}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-medium ${mutedText}`}>
              {isStockMode ? 'Total Nilai Aset' : 'Retur (GOOD / REJECT)'}
            </span>
            <RotateCcw className="h-4 w-4 text-[#B45309] dark:text-[#F59E0B]" />
          </div>
          <p className="font-headline text-2xl font-bold tabular-nums">
            {isStockMode ? formatRupiah(metrics.totalAsset) : `${metrics.retGood} / ${metrics.retReject}`}
          </p>
        </div>
      </section>

      {/* Preview Data Table */}
      <section className={`overflow-hidden rounded-2xl border ${cardCls}`}>
        <header className={`flex items-center justify-between border-b px-6 py-4 ${borderRow}`}>
          <div>
            <h2 className="font-headline text-base font-bold">{REPORT_LABELS[reportType]}</h2>
            <p className={`text-xs ${mutedText}`}>
              Pratinjau tabel sesuai filter & kolom yang dipilih — siap di-export ke CSV atau PDF.
            </p>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`border-b text-xs font-semibold uppercase tracking-wide ${subBarCls} ${mutedText}`}>
                {visibleColumns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 whitespace-nowrap ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? 'divide-[#353445]' : 'divide-[#C7C4D8]'}`}>
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length} className={`px-6 py-10 text-center text-sm ${mutedText}`}>
                    Tidak ada data yang sesuai dengan filter laporan ini.
                  </td>
                </tr>
              ) : (
                tableRows.map((row, idx) => (
                  <tr
                    key={idx}
                    className={darkMode ? 'hover:bg-[#1B1B27]' : 'hover:bg-[#F3F1FA]'}
                  >
                    {visibleColumns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 text-xs tabular-nums ${
                          col.align === 'right' ? 'text-right font-semibold' : 'text-left'
                        } ${col.key === 'sku' ? 'font-mono font-semibold' : ''}`}
                      >
                        {String(row[col.key] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}