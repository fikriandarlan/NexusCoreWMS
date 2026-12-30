import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Eye,
  MapPin,
  Package,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { Category, MovementType, Product } from '../types';
import { formatRupiah } from '../utils/format';

interface CatalogSectionProps {
  darkMode: boolean;
  categories: Category[];
  products: Product[];
  search: string;
  onSearchChange: (val: string) => void;
  selectedCategory: number;
  onCategoryChange: (id: number) => void;
  onlyLowStock: boolean;
  onToggleLowStock: () => void;
  loading: boolean;
  onRefresh: () => void;
  onOpenMovement: (product: Product, type: MovementType) => void;
}

export default function CatalogSection({
  darkMode,
  categories,
  products,
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onlyLowStock,
  onToggleLowStock,
  loading,
  onRefresh,
  onOpenMovement,
}: CatalogSectionProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const innerBoxCls = darkMode
    ? 'bg-[#1B1B27]'
    : 'bg-[#F3F1FA]';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] placeholder:text-[#B4B2C4] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] placeholder:text-[#464555] focus:border-[#3525CD]';
  const theadCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555]';
  const rowCls = darkMode
    ? 'border-[#2E2D3E] hover:bg-[#1E1D2B]'
    : 'border-[#ECE9F6] hover:bg-[#F9F8FD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';

  const handleActionFromModal = (product: Product, type: MovementType) => {
    setSelectedProduct(null);
    onOpenMovement(product, type);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Search & Filter Toolbar */}
      <section
        aria-label="Pencarian dan Filter"
        className={`flex flex-col items-stretch justify-between gap-4 rounded-2xl border p-4 lg:flex-row lg:items-center ${cardCls}`}
      >
        <form
          role="search"
          className="relative flex flex-1 items-center"
          onSubmit={(e) => {
            e.preventDefault();
            onRefresh();
          }}
        >
          <Search className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama produk atau SKU..."
            className={`w-full rounded-lg border py-2 pl-10 pr-4 text-sm outline-none transition-colors ${inputCls}`}
          />
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(Number(e.target.value))}
            aria-label="Filter kategori produk"
            className={`rounded-lg border px-4 py-2 text-sm outline-none transition-colors ${inputCls}`}
          >
            <option value={0}>Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleLowStock}
            aria-pressed={onlyLowStock}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
              onlyLowStock
                ? darkMode
                  ? 'border-[#F59E0B] bg-[#78350F] text-[#FDE68A]'
                  : 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                : darkMode
                ? 'border-[#353445] bg-[#1B1B27] text-[#E4E1EE] hover:bg-[#242332]'
                : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#1B1B24] hover:bg-[#ECE9F6]'
            }`}
          >
            <AlertTriangle className={`h-4 w-4 ${darkMode ? 'text-[#F59E0B]' : 'text-[#B45309]'}`} />
            Low Stock
          </button>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
      </section>

      {/* Catalog Table Section */}
      <section aria-label="Daftar Katalog Produk" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-headline text-[22px] font-bold">Katalog Inventaris</h1>
          <span className={`text-xs ${mutedText}`}>
            Menampilkan {products.length} SKU
          </span>
        </div>

        {products.length === 0 ? (
          <div
            className={`flex flex-col items-center gap-2 rounded-2xl border p-12 text-center ${cardCls}`}
          >
            <Package className={`h-8 w-8 ${mutedText}`} />
            <p className="text-[15px] font-semibold">Tidak ada produk yang cocok</p>
            <p className={`text-xs ${mutedText}`}>
              Coba ubah kata kunci pencarian atau filter kategori.
            </p>
          </div>
        ) : (
          <div className={`overflow-hidden rounded-2xl border ${cardCls}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className={`border-b text-xs font-semibold uppercase tracking-wide ${theadCls}`}>
                  <tr>
                    <th className="w-12 px-4 py-3.5 text-center">No</th>
                    <th className="px-4 py-3.5">Produk</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Lokasi</th>
                    <th className="px-4 py-3.5 text-right">Nilai Satuan</th>
                    <th className="px-4 py-3.5 text-right">Stok</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-4 py-3.5 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-transparent">
                  {products.map((p, index) => {
                    const isLow = p.stock <= (p.min_stock ?? 5);
                    return (
                      <tr key={p.id} className={`border-b transition-colors last:border-b-0 ${rowCls}`}>
                        <td className={`px-4 py-3.5 text-center font-mono text-xs ${mutedText}`}>
                          {index + 1}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold leading-snug">{p.name}</div>
                          <div className={`font-mono text-xs ${mutedText}`}>{p.sku}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              darkMode
                                ? 'bg-[#413F82] text-[#E2DFFF]'
                                : 'bg-[#E2DFFF] text-[#2A276A]'
                            }`}
                          >
                            {p.category_name || 'Tanpa Kategori'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-medium ${
                              darkMode
                                ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4]'
                                : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555]'
                            }`}
                          >
                            <MapPin className="h-3 w-3" />
                            {p.location || 'UNASSIGNED'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums">
                          {formatRupiah(p.price)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums">
                          <span
                            className={`font-bold ${
                              isLow
                                ? darkMode
                                  ? 'text-[#FB7185]'
                                  : 'text-[#BE123C]'
                                : darkMode
                                ? 'text-[#10B981]'
                                : 'text-[#047857]'
                            }`}
                          >
                            {p.stock} unit
                          </span>
                          <div className={`text-[11px] ${mutedText}`}>
                            Min {p.min_stock ?? 5}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              p.is_active
                                ? darkMode
                                  ? 'bg-[#064E3B] text-[#A7F3D0]'
                                  : 'bg-[#D1FAE5] text-[#065F46]'
                                : darkMode
                                ? 'bg-[#2E2D3E] text-[#B4B2C4]'
                                : 'bg-[#ECE9F6] text-[#464555]'
                            }`}
                          >
                            {p.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => setSelectedProduct(p)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                              darkMode
                                ? 'border-[#4F46E5]/50 bg-[#4F46E5]/15 text-[#C3C0FF] hover:bg-[#4F46E5]/25'
                                : 'border-[#4F46E5]/30 bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#E0E7FF]'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Product Detail Modal */}
      {selectedProduct && (() => {
        const p = selectedProduct;
        const isLow = p.stock <= (p.min_stock ?? 5);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedProduct(null)}
          >
            <div
              className={`relative flex w-full max-w-lg flex-col gap-6 rounded-2xl border p-6 shadow-xl ${cardCls} ${
                darkMode ? 'border-[#C3C0FF]/40' : 'border-[#3525CD]/40'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Tutup detail produk"
                className={`absolute right-4 top-4 rounded-lg p-1.5 transition-opacity hover:opacity-100 opacity-65 ${mutedText}`}
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex flex-col gap-4 pr-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <span className={`font-mono text-xs font-medium ${mutedText}`}>
                      {p.sku}
                    </span>
                    <h3 className="font-headline text-xl font-semibold leading-snug">
                      {p.name}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      p.is_active
                        ? darkMode
                          ? 'bg-[#064E3B] text-[#A7F3D0]'
                          : 'bg-[#D1FAE5] text-[#065F46]'
                        : darkMode
                        ? 'bg-[#2E2D3E] text-[#B4B2C4]'
                        : 'bg-[#ECE9F6] text-[#464555]'
                    }`}
                  >
                    {p.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>

                <p className={`text-sm leading-relaxed ${mutedText}`}>
                  {p.description || 'Tidak ada deskripsi produk.'}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      darkMode
                        ? 'bg-[#413F82] text-[#E2DFFF]'
                        : 'bg-[#E2DFFF] text-[#2A276A]'
                    }`}
                  >
                    {p.category_name || 'Tanpa Kategori'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-medium ${
                      darkMode
                        ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4]'
                        : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555]'
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    {p.location || 'UNASSIGNED'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div
                  className={`flex items-center justify-between gap-4 rounded-xl p-4 ${innerBoxCls}`}
                >
                  <div>
                    <p className={`text-xs font-medium ${mutedText}`}>Nilai Satuan</p>
                    <p className="font-headline text-base font-bold tabular-nums">
                      {formatRupiah(p.price)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-xs font-medium ${mutedText}`}>
                      Stok (Min {p.min_stock ?? 5})
                    </p>
                    <p
                      className={`font-headline text-base font-bold tabular-nums ${
                        isLow
                          ? darkMode
                            ? 'text-[#FB7185]'
                            : 'text-[#BE123C]'
                          : darkMode
                          ? 'text-[#10B981]'
                          : 'text-[#047857]'
                      }`}
                    >
                      {p.stock} unit
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleActionFromModal(p, 'IN')}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      darkMode
                        ? 'bg-[#10B981] text-[#022C22]'
                        : 'bg-[#047857] text-white'
                    }`}
                  >
                    <ArrowDownLeft className="h-4 w-4" />
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => handleActionFromModal(p, 'OUT')}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90 ${
                      darkMode
                        ? 'bg-[#FB7185] text-[#4C0519]'
                        : 'bg-[#BE123C] text-white'
                    }`}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    Keluar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleActionFromModal(p, 'ADJUSTMENT')}
                    title="Stock Opname / Retur"
                    aria-label={`Opname atau Retur ${p.name}`}
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      darkMode
                        ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4] hover:bg-[#242332] hover:text-[#E4E1EE]'
                        : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555] hover:bg-[#ECE9F6] hover:text-[#1B1B24]'
                    }`}
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}