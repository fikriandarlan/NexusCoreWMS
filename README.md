# NexusCore WMS

**NexusCore WMS** adalah aplikasi **Warehouse Management System (WMS)** full-stack yang dibangun dengan **Go (Clean Architecture)**, **PostgreSQL**, **Redis**, dan **React + TypeScript + Vite + Tailwind CSS**, seluruhnya di-orkestrasi menggunakan **Docker Compose**.

## Fitur Utama (Cakupan MVP)

| Proses WMS | Status | Keterangan Implementasi |
| :--- | :--- | :--- |
| **1. Penerimaan (Receiving)** | MVP | Pencatatan barang masuk (`IN`) dari supplier beserta nomor referensi dokumen / surat jalan. |
| **2. Penempatan (Put-away)** | Sederhana | Kolom lokasi rak/bin (`location`) pada produk untuk mencatat posisi fisik barang di gudang. |
| **3. Manajemen Inventaris** | MVP | Monitoring stok real-time, batas minimum stok (`min_stock`) untuk alert **Low Stock**, dan **Stock Opname** (`ADJUSTMENT`). |
| **4. Pengisian Ulang (Replenishment)** | Tahap 2 | Notifikasi otomatis atau perpindahan stok antar lokasi (opsional). |
| **5. Pengambilan (Picking)** | - | Di-skip (fokus pada manajemen stok gudang murni tanpa modul order). |
| **6. Pengemasan (Packing)** | - | Di-skip (terkait transaksi order & label kurir). |
| **7. Pengiriman (Shipping)** | Disederhanakan | Pencatatan barang keluar (`OUT`) dengan nomor referensi surat jalan/DO dan penguncian transaksi (`SELECT FOR UPDATE`). |
| **8. Manajemen Retur (Returns)** | MVP | Pencatatan retur (`RETURN`) dengan pilihan kondisi: **GOOD** (restock) atau **REJECT** (rusak, tidak menambah stok aktif). |
| **9. Pelaporan & Analitik** | MVP | Ringkasan KPI dashboard, tab **Laporan** dengan filter rentang tanggal, valuasi stok per kategori & lokasi rak, daftar prioritas restock, serta **Export CSV**. |

## Tech Stack

* **Backend (`NexusCoreWMSAPI/`):** Go (Golang), Clean Architecture, PostgreSQL 16, Redis, JWT Authentication
* **Frontend (`NexusCoreWMSWeb/`):** React, TypeScript, Vite, Tailwind CSS, `lucide-react`, Dark/Light Mode
* **Infrastructure:** Docker Compose (Backend, Frontend/Nginx, PostgreSQL, Redis, Adminer)

## Menjalankan Secara Lokal

1. Clone repository:
   ```bash
   git clone https://github.com/fikriandarlan/NexusCoreWMS.git
   cd NexusCoreWMS
   ```

2. Jalankan seluruh layanan dengan Docker Compose:
   ```bash
   docker compose up --build -d
   ```

3. Akses aplikasi:
   * **Frontend (Web App):** `http://localhost:3000`
   * **Backend API:** `http://localhost:8085/api/v1`
   * **Adminer (DB Client):** `http://localhost:8081`

## Akun Default Admin

* **Email:** `admin@nexuscore.com`
* **Password:** `Admin123!`

## Struktur Monorepo

```text
NexusCoreWMS/
├── NexusCoreWMSAPI/     # Backend Go (Clean Architecture, PostgreSQL, Redis)
├── NexusCoreWMSWeb/     # Frontend React + TypeScript + Vite + Tailwind CSS
├── docker-compose.yml   # Orkestrasi layanan lokal
└── README.md
```
