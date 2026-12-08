# Blue-ERP — Sistem Kasir & Manajemen Bisnis

Aplikasi web untuk mengelola operasional bisnis dalam satu dashboard: kasir (POS), dapur, produk, pelanggan, staf, dan top-up, dengan asisten AI.

## Fitur Utama

- **POS (Kasir):** transaksi penjualan di `src/pages/POS.tsx`.
- **Dapur (Kitchen):** pemantauan pesanan dapur.
- **Produk:** manajemen katalog produk.
- **Pelanggan:** daftar pelanggan dan menu pelanggan.
- **Staf:** manajemen daftar staf.
- **Top-Up:** pengelolaan top-up.
- **Dashboard:** ringkasan operasional bisnis.
- **AI Assistant:** asisten berbasis Google Generative AI.
- **Autentikasi:** login dan registrasi (bcrypt), dengan routing dan proteksi halaman.

## Tech Stack

- React 19 + TypeScript + Vite
- Supabase (database & autentikasi)
- Google Generative AI
- React Query, Zustand (state management), Zod + React Hook Form (validasi form)
- React Router, Tailwind CSS, Radix UI
- Vitest (pengujian)

## Cara Menjalankan

```bash
npm install
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173) di browser (port default Vite).

Untuk produksi:

```bash
npm run build
npm run preview
```

Untuk menjalankan pengujian:

```bash
npm test
```
