import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { Product } from '../types';

interface StockBarChartProps {
  darkMode: boolean;
  products: Product[];
}

type LimitOption = '10' | '20' | 'ALL';
type SortOption = 'DESC' | 'ASC';

export default function StockBarChart({ darkMode, products }: StockBarChartProps) {
  const [limit, setLimit] = useState<LimitOption>('10');
  const [sortBy, setSortBy] = useState<SortOption>('DESC');

  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';
  const trackCls = darkMode ? 'bg-[#1B1B27]' : 'bg-[#F3F1FA]';
  const selectCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] focus:border-[#3525CD]';

  const { items, maxStock, totalCount } = useMemo(() => {
    const sorted = [...products].sort((a, b) =>
      sortBy === 'DESC' ? b.stock - a.stock : a.stock - b.stock
    );
    const sliced = limit === 'ALL' ? sorted : sorted.slice(0, Number(limit));
    const max = Math.max(...sliced.map((p) => p.stock), 1);
    return { items: sliced, maxStock: max, totalCount: sorted.length };
  }, [products, limit, sortBy]);

  if (products.length === 0) return null;

  return (
    <section
      aria-label="Grafik Stok per SKU"
      className={`rounded-2xl border p-6 transition-colors ${cardCls}`}
    >
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              darkMode
                ? 'bg-[#413F82] text-[#E2DFFF]'
                : 'bg-[#E2DFFF] text-[#2A276A]'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-headline text-sm font-semibold">
              Distribusi Stok per SKU
            </h2>
            <p className={`text-xs ${mutedText}`}>
              Menampilkan {items.length} dari {totalCount} SKU
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan grafik stok"
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium outline-none transition-colors ${selectCls}`}
            >
              <option value="DESC">Stok Terbanyak</option>
              <option value="ASC">Stok Terendah</option>
            </select>
            <select
              value={limit}
              onChange={(e) => setLimit(e.target.value as LimitOption)}
              aria-label="Batasi jumlah SKU"
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium outline-none transition-colors ${selectCls}`}
            >
              <option value="10">Top 10 SKU</option>
              <option value="20">Top 20 SKU</option>
              <option value="ALL">Semua SKU ({totalCount})</option>
            </select>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#047857] dark:bg-[#10B981]" />
              <span className={mutedText}>Aman</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#BE123C] dark:bg-[#FB7185]" />
              <span className={mutedText}>Low Stock</span>
            </span>
          </div>
        </div>
      </header>

      <div className="overflow-x-auto pb-2">
        <div
          className="flex items-end gap-3 pt-4"
          style={{
            minWidth: `${Math.max(items.length * 80, 320)}px`,
            height: '185px',
          }}
        >
          {items.map((p) => {
            const pct = Math.max(Math.round((p.stock / maxStock) * 100), p.stock > 0 ? 6 : 2);
            const isLow = p.stock <= (p.min_stock ?? 5);
            const barColor = isLow
              ? darkMode
                ? 'bg-[#FB7185]'
                : 'bg-[#BE123C]'
              : darkMode
              ? 'bg-[#10B981]'
              : 'bg-[#047857]';
            const valueColor = isLow
              ? darkMode
                ? 'text-[#FB7185]'
                : 'text-[#BE123C]'
              : darkMode
              ? 'text-[#10B981]'
              : 'text-[#047857]';

            return (
              <div
                key={p.id}
                className="group flex h-full min-w-[76px] flex-1 flex-col items-center justify-end gap-1.5"
                title={`${p.name} (${p.sku}) — Rak: ${p.location || 'UNASSIGNED'} | Stok: ${p.stock} unit (Min: ${p.min_stock ?? 0})`}
              >
                <span className={`text-[11px] font-bold tabular-nums ${valueColor}`}>
                  {p.stock}
                </span>
                <div className={`relative flex h-full w-full max-w-[44px] items-end overflow-hidden rounded-t-md ${trackCls}`}>
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 group-hover:opacity-85 ${barColor}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <div className="flex w-full flex-col items-center text-center">
                  <span className="max-w-[72px] truncate font-mono text-[10px] font-semibold">
                    {p.sku}
                  </span>
                  <span className={`max-w-[72px] truncate text-[9px] ${mutedText}`}>
                    {p.location || 'UNASSIGNED'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}