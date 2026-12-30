import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Search, Trash2 } from 'lucide-react';
import type { Category, Product } from '../types';
import { formatRupiah } from '../utils/format';
import UserManagementPanel from './UserManagementPanel';
import AuditLogPanel from './AuditLogPanel';

interface AdminSectionProps {
  token: string;
  darkMode: boolean;
  products: Product[];
  categories: Category[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onCreateCategory: (name: string, description: string) => Promise<void>;
  onEditCategory?: (category: Category) => void;
}

export default function AdminSection({
  token,
  darkMode,
  products,
  categories,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onCreateCategory,
  onEditCategory,
}: AdminSectionProps) {
  const [subTab, setSubTab] = useState<'master' | 'users' | 'audit'>('master');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const onNotify = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const cardCls = darkMode
    ? 'border-[#353445] bg-[#161520]'
    : 'border-[#C7C4D8] bg-white';
  const subBarCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27]'
    : 'border-[#C7C4D8] bg-[#F3F1FA]';
  const inputCls = darkMode
    ? 'border-[#353445] bg-[#161520] text-[#E4E1EE] placeholder:text-[#B4B2C4] focus:border-[#C3C0FF]'
    : 'border-[#C7C4D8] bg-white text-[#1B1B24] placeholder:text-[#464555] focus:border-[#3525CD]';
  const mutedText = darkMode ? 'text-[#B4B2C4]' : 'text-[#464555]';
  const borderRow = darkMode ? 'border-[#353445]' : 'border-[#C7C4D8]';
  const badgeCatCls = darkMode
    ? 'bg-[#413F82] text-[#E2DFFF]'
    : 'bg-[#E2DFFF] text-[#2A276A]';
  const rakCls = darkMode
    ? 'border-[#353445] bg-[#1B1B27] text-[#B4B2C4]'
    : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#464555]';

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q);
      const matchCat =
        selectedCategory === 'all' || (p.category_name || '') === selectedCategory;
      return matchQ && matchCat;
    });
  }, [products, searchQuery, selectedCategory]);

  const skuCountByCategory = useMemo(() => {
    const map = new Map<number, number>();
    products.forEach((p) => {
      if (p.category_id != null) map.set(p.category_id, (map.get(p.category_id) || 0) + 1);
    });
    return map;
  }, [products]);

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setSavingCat(true);
    try {
      await onCreateCategory(catName.trim(), catDesc.trim());
      setCatName('');
      setCatDesc('');
    } finally {
      setSavingCat(false);
    }
  };

  const activeCount = products.filter((p) => p.is_active !== false).length;

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed top-5 left-1/2 z-[100] -translate-x-1/2 rounded-lg border px-4 py-2 text-xs font-medium shadow-lg ${
            toast.type === 'error'
              ? 'border-rose-500/40 bg-rose-600 text-white'
              : 'border-emerald-500/40 bg-emerald-600 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className={`inline-flex flex-wrap gap-1.5 rounded-xl border p-1 ${subBarCls}`}>
        <button
          type="button"
          onClick={() => setSubTab('master')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            subTab === 'master'
              ? 'bg-[#5B4CE6] text-white shadow-sm'
              : darkMode
              ? 'text-[#B4B2C4] hover:text-white'
              : 'text-[#5E5C73] hover:text-[#1B1B24]'
          }`}
        >
          Produk & Kategori
        </button>
        <button
          type="button"
          onClick={() => setSubTab('users')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            subTab === 'users'
              ? 'bg-[#5B4CE6] text-white shadow-sm'
              : darkMode
              ? 'text-[#B4B2C4] hover:text-white'
              : 'text-[#5E5C73] hover:text-[#1B1B24]'
          }`}
        >
          Manajemen User
        </button>
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
            subTab === 'audit'
              ? 'bg-[#5B4CE6] text-white shadow-sm'
              : darkMode
              ? 'text-[#B4B2C4] hover:text-white'
              : 'text-[#5E5C73] hover:text-[#1B1B24]'
          }`}
        >
          Audit Log
        </button>
      </div>

      {subTab === 'users' ? (
        <UserManagementPanel token={token} darkMode={darkMode} onNotify={onNotify} />
      ) : subTab === 'audit' ? (
        <AuditLogPanel token={token} darkMode={darkMode} onNotify={onNotify} />
      ) : (
        <>
    <section
      aria-label="Panel Administrasi Master Data"
      className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
    >
      {/* Left Column (8 cols): Master Data Produk Gudang */}
      <article className={`flex flex-col overflow-hidden rounded-2xl border lg:col-span-8 ${cardCls}`}>
        <header className={`flex flex-wrap items-center justify-between gap-4 border-b p-6 ${borderRow}`}>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[22px] font-bold">Master Data Produk Gudang</h1>
            <p className={`text-xs ${mutedText}`}>
              Kelola SKU, lokasi rak, batas minimum stok, dan status aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk</span>
          </button>
        </header>

        {/* Quick Filter Strip */}
        <div className={`flex flex-col items-stretch justify-between gap-2 border-b px-6 py-4 sm:flex-row sm:items-center ${subBarCls}`}>
          <div className="relative flex flex-1 items-center">
            <Search className={`pointer-events-none absolute left-3 h-4 w-4 ${mutedText}`} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari SKU atau nama produk"
              placeholder="Cari SKU, nama produk, atau rak..."
              className={`w-full rounded-lg border py-2 pl-10 pr-4 text-sm outline-none transition-colors ${inputCls}`}
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter kategori"
            className={`rounded-lg border px-4 py-2 text-sm outline-none transition-colors ${inputCls}`}
          >
            <option value="all">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Responsive Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`border-b text-xs font-semibold uppercase tracking-wide ${subBarCls} ${mutedText}`}>
                <th scope="col" className="px-6 py-3.5">SKU / Produk</th>
                <th scope="col" className="px-4 py-3.5">Rak</th>
                <th scope="col" className="px-4 py-3.5 text-right">Harga</th>
                <th scope="col" className="px-4 py-3.5 text-right">Stok</th>
                <th scope="col" className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? 'divide-[#353445]' : 'divide-[#C7C4D8]'}`}>
              {filteredProducts.map((p) => {
                const isLow = p.stock <= (p.min_stock ?? 5);
                return (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      darkMode ? 'hover:bg-[#1B1B27]' : 'hover:bg-[#F3F1FA]'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold">{p.name}</span>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-mono text-xs ${mutedText}`}>{p.sku}</span>
                          <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${badgeCatCls}`}>
                            {p.category_name || 'Tanpa Kategori'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className={`inline-flex items-center rounded border px-2 py-1 font-mono text-xs ${rakCls}`}>
                        {p.location || 'UNASSIGNED'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm tabular-nums">
                      {formatRupiah(p.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right">
                      <div className="flex flex-col items-end">
                        <span
                          className={`text-sm font-semibold tabular-nums ${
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
                        <span className={`text-xs tabular-nums ${mutedText}`}>
                          Min {p.min_stock ?? 5}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                            darkMode
                              ? 'border-[#353445] bg-[#1B1B27] text-[#C3C0FF] hover:bg-[#413F82]'
                              : 'border-[#C7C4D8] bg-[#F3F1FA] text-[#3525CD] hover:bg-[#E2DFFF]'
                          }`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProduct(p)}
                          aria-label={`Hapus ${p.name}`}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-opacity hover:opacity-90 ${
                            darkMode
                              ? 'border-[#881337] bg-[#881337] text-[#FFE4E6]'
                              : 'border-[#FFE4E6] bg-[#FFE4E6] text-[#9F1239]'
                          }`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        <footer className={`flex items-center justify-between gap-4 border-t px-6 py-3.5 text-xs ${subBarCls} ${mutedText}`}>
          <span>
            Menampilkan {filteredProducts.length} dari {products.length} produk
          </span>
          <span>
            {activeCount === products.length
              ? 'Semua SKU berstatus Aktif'
              : `${activeCount} dari ${products.length} SKU berstatus Aktif`}
          </span>
        </footer>
      </article>

      {/* Right Column (4 cols): Category Management */}
      <aside className="flex flex-col gap-6 lg:col-span-4">
        <article className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
          <header className="flex flex-col gap-1">
            <h2 className="font-headline text-lg font-semibold">Tambah Kategori</h2>
            <p className={`text-xs ${mutedText}`}>
              Kelompokkan SKU agar pencarian dan laporan lebih terstruktur.
            </p>
          </header>

          <form onSubmit={handleSaveCategory} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-name" className="text-xs font-medium">
                Nama Kategori <span className="text-rose-500">*</span>
              </label>
              <input
                id="cat-name"
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Contoh: Server & Networking"
                className={`w-full rounded-lg border px-4 py-2 text-sm outline-none transition-colors ${inputCls}`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="cat-desc" className="text-xs font-medium">
                Deskripsi
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Opsional..."
                className={`w-full rounded-lg border px-4 py-2 text-sm outline-none transition-colors ${inputCls}`}
              />
            </div>

            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-[#DAD7FF] transition-opacity hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{savingCat ? 'Menyimpan...' : 'Simpan Kategori'}</span>
            </button>
          </form>
        </article>

        <article className={`flex flex-col gap-4 rounded-2xl border p-6 ${cardCls}`}>
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-base font-semibold">Kategori Aktif</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeCatCls}`}>
              {categories.length} Kategori
            </span>
          </header>

          <ul className="flex flex-col gap-2">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-4 ${
                  darkMode
                    ? 'border-[#353445] bg-[#1B1B27]'
                    : 'border-[#C7C4D8] bg-[#F3F1FA]'
                }`}
              >
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">{cat.name}</span>
                  <span className={`text-xs ${mutedText}`}>
                    {skuCountByCategory.get(cat.id) || 0} SKU terdaftar
                  </span>
                </div>
                {onEditCategory && (
                  <button
                    type="button"
                    onClick={() => onEditCategory(cat)}
                    aria-label={`Edit kategori ${cat.name}`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      darkMode
                        ? 'border-[#353445] bg-[#161520] text-[#B4B2C4] hover:text-[#C3C0FF]'
                        : 'border-[#C7C4D8] bg-white text-[#464555] hover:text-[#3525CD]'
                    }`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </article>
      </aside>
    </section>
        </>
      )}
    </div>
  );
}
