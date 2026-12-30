import { AlertTriangle, Layers, Package, Zap } from 'lucide-react';

interface StatsCardsProps {
  totalSku: number;
  totalUnits: number;
  lowStockCount: number;
  cacheStatus: string | null;
  darkMode: boolean;
}

export default function StatsCards({
  totalSku,
  totalUnits,
  lowStockCount,
  cacheStatus,
  darkMode,
}: StatsCardsProps) {
  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';
  const secBox = darkMode
    ? 'bg-[#413F82] text-[#E2DFFF]'
    : 'bg-[#E2DFFF] text-[#2A276A]';
  const warnBox = darkMode
    ? 'bg-[#78350F] text-[#FDE68A]'
    : 'bg-[#FEF3C7] text-[#92400E]';
  const okBox = darkMode
    ? 'bg-[#064E3B] text-[#A7F3D0]'
    : 'bg-[#D1FAE5] text-[#065F46]';
  const dangerBadge = darkMode
    ? 'bg-[#881337] text-[#FFE4E6]'
    : 'bg-[#FFE4E6] text-[#9F1239]';

  const isHit = cacheStatus === 'HIT';

  return (
    <section
      aria-label="Ringkasan Inventaris"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* KPI 1: Total SKU */}
      <article className={`flex flex-col justify-between gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-xs font-medium ${mutedText}`}>Total SKU</h2>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${secBox}`}>
            <Layers className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-headline text-[28px] font-bold leading-none tabular-nums">
            {totalSku}
          </p>
          <span className={`text-xs ${mutedText}`}>Produk terdaftar</span>
        </div>
      </article>

      {/* KPI 2: Total Unit Stok */}
      <article className={`flex flex-col justify-between gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-xs font-medium ${mutedText}`}>Total Unit Stok</h2>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${secBox}`}>
            <Package className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-headline text-[28px] font-bold leading-none tabular-nums">
            {totalUnits}
          </p>
          <span className={`text-xs ${mutedText}`}>Unit tersedia</span>
        </div>
      </article>

      {/* KPI 3: Stok Menipis */}
      <article className={`flex flex-col justify-between gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-xs font-medium ${mutedText}`}>Stok Menipis (Low Stock)</h2>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${warnBox}`}>
            <AlertTriangle className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-headline text-[28px] font-bold leading-none tabular-nums">
            {lowStockCount}
          </p>
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              lowStockCount > 0 ? dangerBadge : okBox
            }`}
          >
            {lowStockCount > 0 ? 'Perlu restock' : 'Semua aman'}
          </span>
        </div>
      </article>

      {/* KPI 4: Cache Redis */}
      <article className={`flex flex-col justify-between gap-4 rounded-2xl border p-6 ${cardCls}`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={`text-xs font-medium ${mutedText}`}>Cache Redis</h2>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${okBox}`}>
            <Zap className="h-4 w-4" />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p
            className={`font-mono text-sm font-semibold ${
              isHit
                ? darkMode
                  ? 'text-[#10B981]'
                  : 'text-[#047857]'
                : darkMode
                ? 'text-[#C3C0FF]'
                : 'text-[#3525CD]'
            }`}
          >
            X-Cache: {cacheStatus || 'MISS'}
          </p>
          <span className={`text-xs ${mutedText}`}>Aktif</span>
        </div>
      </article>
    </section>
  );
}