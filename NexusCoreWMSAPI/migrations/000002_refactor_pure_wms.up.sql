-- 1. Hapus modul Order
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;

-- 2. Tambah atribut WMS pada tabel products
ALTER TABLE products
    ADD COLUMN IF NOT EXISTS min_stock INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN IF NOT EXISTS location VARCHAR(100) NOT NULL DEFAULT 'UNASSIGNED';

-- 3. Perluas tabel stock_movements untuk operasional WMS murni
ALTER TABLE stock_movements
    ADD COLUMN IF NOT EXISTS reference_no VARCHAR(100) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS condition VARCHAR(20) NOT NULL DEFAULT 'GOOD',
    ADD COLUMN IF NOT EXISTS stock_after INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;

-- Pastikan constraint movement_type mendukung IN, OUT, ADJUSTMENT, RETURN
ALTER TABLE stock_movements DROP CONSTRAINT IF EXISTS stock_movements_movement_type_check;
ALTER TABLE stock_movements
    ADD CONSTRAINT stock_movements_movement_type_check
    CHECK (movement_type IN ('IN', 'OUT', 'ADJUSTMENT', 'RETURN'));

CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_type ON stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at ON stock_movements(created_at DESC);