ALTER TABLE stock_movements
    DROP COLUMN IF EXISTS reference_no,
    DROP COLUMN IF EXISTS condition,
    DROP COLUMN IF EXISTS stock_after,
    DROP COLUMN IF EXISTS notes,
    DROP COLUMN IF EXISTS created_by;

ALTER TABLE products
    DROP COLUMN IF EXISTS min_stock,
    DROP COLUMN IF EXISTS location;