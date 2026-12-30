import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { Product } from '../types';
import { formatRupiah } from '../utils/format';

interface AdminSectionProps {
  darkMode: boolean;
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (p: Product) => void;
  onDeleteProduct: (p: Product) => void;
  onCreateCategory: (name: string, description: string) => Promise<void>;
}

export default function AdminSection({
  darkMode,
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onCreateCategory,
}: AdminSectionProps) {
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const cardCls = darkMode
    ? 'bg-slate-900/90 border-slate-800'
    : 'bg-white border-slate-200 shadow-sm';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkMode
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  const handleSubmitCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await onCreateCategory(catName.trim(), catDesc.trim());
    setCatName('');
    setCatDesc('');
  };

  return (
    <section className="grid gap-6 lg:grid-cols-3">
      <div className={`lg:col-span-2 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Master Data Produk Gudang</h2>
            <p className={`text-xs ${mutedText}`}>Kelola SKU, lokasi rak, batas minimum stok, dan status aktif.</p>
          </div>
          <button
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" /> Tambah Produk
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className={`border-b text-xs uppercase ${
                  darkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                }`}
              >
                <th className="py-2.5 pr-3">SKU / Produk</th>
                <th className="py-2.5 pr-3">Rak</th>
                <th className="py-2.5 pr-3">Harga</th>
                <th className="py-2.5 pr-3">Stok</th>
                <th className="py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? 'divide-slate-800/70' : 'divide-slate-200'}`}>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{p.name}</p>
                    <p className={`font-mono text-xs ${mutedText}`}>{p.sku}</p>
                  </td>
                  <td className="py-3 pr-3 text-xs">{p.location || 'UNASSIGNED'}</td>
                  <td className="py-3 pr-3 text-xs font-medium">{formatRupiah(p.price)}</td>
                  <td className="py-3 pr-3 font-semibold">{p.stock}</td>
                  <td className="py-3 text-right space-x-2">
                    <button
                      onClick={() => onEditProduct(p)}
                      className="inline-flex rounded-lg bg-indigo-500/15 p-1.5 text-indigo-400 hover:bg-indigo-500/25"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDeleteProduct(p)}
                      className="inline-flex rounded-lg bg-rose-500/15 p-1.5 text-rose-500 hover:bg-rose-500/25"
                      title="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`rounded-2xl border p-5 space-y-4 h-fit ${cardCls}`}>
        <h2 className="text-lg font-bold">Tambah Kategori</h2>
        <form onSubmit={handleSubmitCategory} className="space-y-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Nama Kategori</label>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Contoh: Server & Networking"
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Deskripsi</label>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Opsional..."
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Simpan Kategori
          </button>
        </form>
      </div>
    </section>
  );
}