import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Category, Product } from '../../types';
import { formatNumberInput, parseNumberInput } from '../../utils/format';

interface ProductFormData {
  category_id: number | null;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  min_stock: number;
  location: string;
  is_active: boolean;
}

interface ProductModalProps {
  darkMode: boolean;
  categories: Category[];
  editingProduct: Product | null;
  onClose: () => void;
  onSubmit: (data: ProductFormData) => Promise<void>;
}

export default function ProductModal({
  darkMode,
  categories,
  editingProduct,
  onClose,
  onSubmit,
}: ProductModalProps) {
  const [categoryId, setCategoryId] = useState(
    editingProduct?.category_id ? String(editingProduct.category_id) : categories[0]?.id ? String(categories[0].id) : ''
  );
  const [sku, setSku] = useState(editingProduct?.sku || '');
  const [name, setName] = useState(editingProduct?.name || '');
  const [desc, setDesc] = useState(editingProduct?.description || '');
  const [priceText, setPriceText] = useState(editingProduct ? formatNumberInput(String(editingProduct.price)) : '');
  const [stock, setStock] = useState(editingProduct ? String(editingProduct.stock) : '0');
  const [minStock, setMinStock] = useState(editingProduct ? String(editingProduct.min_stock ?? 5) : '5');
  const [location, setLocation] = useState(editingProduct?.location || 'RAK-A1');
  const [isActive, setIsActive] = useState(editingProduct ? editingProduct.is_active : true);

  const cardCls = darkMode
    ? 'bg-slate-900 border-slate-800'
    : 'bg-white border-slate-200 shadow-xl';
  const mutedText = darkMode ? 'text-slate-400' : 'text-slate-500';
  const inputCls = darkMode
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-indigo-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      category_id: categoryId ? Number(categoryId) : null,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      description: desc.trim(),
      price: parseNumberInput(priceText),
      stock: Number(stock),
      min_stock: Number(minStock),
      location: location.trim() || 'UNASSIGNED',
      is_active: isActive,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className={`w-full max-w-lg rounded-2xl border p-6 ${cardCls}`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">{editingProduct ? 'Edit Produk Gudang' : 'Tambah Produk Baru'}</h3>
          <button onClick={onClose} className={mutedText}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>SKU <span className="text-rose-500">*</span></label>
              <input
                required
                disabled={!!editingProduct}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="WMS-001"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none disabled:opacity-60 ${inputCls}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Kategori <span className="text-rose-500">*</span></label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              >
                <option value="">Tanpa Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Nama Produk <span className="text-rose-500">*</span></label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Deskripsi</label>
            <textarea
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Harga Satuan (Rp) <span className="text-rose-500">*</span></label>
              <input
                required
                value={priceText}
                onChange={(e) => setPriceText(formatNumberInput(e.target.value))}
                placeholder="100.000"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Lokasi Rak / Bin <span className="text-rose-500">*</span></label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="RAK-A1"
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Stok <span className="text-rose-500">*</span></label>
              <input
                required
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Batas Min. Stok <span className="text-rose-500">*</span></label>
              <input
                required
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              />
            </div>
          </div>

          {editingProduct && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-500"
              />
              Produk Aktif
            </label>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            {editingProduct ? 'Simpan Perubahan' : 'Tambahkan Produk'}
          </button>
        </form>
      </div>
    </div>
  );
}