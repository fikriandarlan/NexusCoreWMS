import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CreateStockMovementPayload, ItemCondition, MovementType, Product } from '../../types';

interface MovementModalProps {
  darkMode: boolean;
  product: Product;
  defaultType: MovementType;
  onClose: () => void;
  onSubmit: (payload: CreateStockMovementPayload) => Promise<void>;
}

export default function MovementModal({
  darkMode,
  product,
  defaultType,
  onClose,
  onSubmit,
}: MovementModalProps) {
  const [mvType, setMvType] = useState<MovementType>(defaultType);
  const [qty, setQty] = useState(defaultType === 'ADJUSTMENT' ? String(product.stock) : '1');
  const [refNo, setRefNo] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('GOOD');
  const [notes, setNotes] = useState('');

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
      product_id: product.id,
      movement_type: mvType,
      quantity: Number(qty),
      reference_no: refNo.trim(),
      condition: mvType === 'RETURN' ? condition : 'GOOD',
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className={`w-full max-w-md rounded-2xl border p-6 ${cardCls}`}>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">Catat Mutasi Stok</h3>
            <p className={`text-xs ${mutedText}`}>
              {product.name} ({product.sku}) • Stok saat ini: <b>{product.stock}</b>
            </p>
          </div>
          <button onClick={onClose} className={mutedText}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Tipe Mutasi <span className="text-rose-500">*</span></label>
            <select
              value={mvType}
              onChange={(e) => setMvType(e.target.value as MovementType)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            >
              <option value="IN">IN — Barang Masuk (Receiving)</option>
              <option value="OUT">OUT — Barang Keluar</option>
              <option value="ADJUSTMENT">ADJUSTMENT — Stock Opname (Set Stok Fisik)</option>
              <option value="RETURN">RETURN — Retur Barang</option>
            </select>
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>
              {mvType === 'ADJUSTMENT' ? 'Jumlah Stok Fisik Terbaru' : 'Jumlah (Qty)'}
            </label>
            <input
              required
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>

          {mvType === 'RETURN' && (
            <div>
              <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Kondisi Barang Retur</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
              >
                <option value="GOOD">GOOD (Layak Restock — menambah stok aktif)</option>
                <option value="REJECT">REJECT (Rusak — tidak menambah stok aktif)</option>
              </select>
            </div>
          )}

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>No. Referensi (PO / Surat Jalan)</label>
            <input
              value={refNo}
              onChange={(e) => setRefNo(e.target.value)}
              placeholder="Contoh: SJ-2026-001"
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>

          <div>
            <label className={`mb-1 block text-xs font-medium ${mutedText}`}>Catatan</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Keterangan mutasi..."
              className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${inputCls}`}
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Simpan Mutasi Stok
          </button>
        </form>
      </div>
    </div>
  );
}