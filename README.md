# VILLARÉ — VILLA RENTAL & MANAGEMENT SYSTEM

> **Tagline:** *Stay Better, Live Beautifully.*

Villaré adalah platform penyewaan dan manajemen villa premium terkurasi di **Bogor, Jawa Barat, Indonesia** (Puncak, Cisarua, Megamendung, Sentul, Ciawi, Babakan Madang, Tamansari, dan sekitarnya).

---

## 1. Filosofi Brand
- **Konsep Nama:** **Villa + "-ré"** (Refined, Elegance, Rejuvenation, Relaxing).
- **Esensi:** *Villaré bukan sekadar tempat untuk menginap, tetapi sebuah pengalaman untuk beristirahat, menikmati suasana, dan menciptakan kenangan.*
- **Gaya Desain:** Modern Luxury Hospitality, tenang, elegan, bebas dari distorsi elemen AI generic, konsisten dengan standar 60-30-10 color discipline dan tipografi Cormorant Garamond & Plus Jakarta Sans.

---

## 2. Fitur Utama & Alur Sistem

### A. Alur Tamu (Guest)
1. **Multi-Page Website:** Berpindah antar halaman mandiri (`/`, `/about`, `/villas`, `/destinations`, `/how-it-works`, `/faq`, `/contact`).
2. **Katalog & Filter:** Pencarian cerdas berdasarkan area Bogor, jumlah tamu, rentang harga IDR, dan sorting.
3. **Detail Villa & Kalkulasi Harga:** Pilihan unit villa spesifik, kalender ketersediaan, pencegah double-booking, rincian malam, diskon durasi, dan biaya layanan.
4. **Metode Pembayaran Lengkap:**
   - **QRIS:** QR dinamis sesuai standar QRIS Indonesia dengan nominal pas.
   - **Virtual Account:** BCA, Mandiri, BNI dengan fitur salin nomor VA.
   - **Transfer Bank:** Dilengkapi simulasi unggah bukti transfer.
   - **E-Wallet:** GoPay, OVO, Dana.
5. **Invoice Digital:** Resmi, dapat diunduh atau dicetak (`/invoices/:id`).
6. **Guest Portal (`/guest/dashboard`):** Riwayat reservasi, status booking, profil, dan akses cepat.

### B. Alur Pemilik Properti (Owner)
1. **Owner Dashboard (`/owner/dashboard`):** Metrik portofolio (20+ properti, 32+ unit), tingkat okupansi, total pendapatan IDR, grafik tren pendapatan, dan status unit.
2. **Manajemen Properti (`/owner/properties`):** Tambah, edit, hapus properti lengkap dengan foto, titik koordinat, aturan, dan fasilitas.
3. **Manajemen Unit (`/owner/units`):** Kelola kamar, kapasitas tamu, harga/malam numerik IDR, amenities, dan status (*Available, Occupied, Maintenance, Inactive*).
4. **Manajemen Pemesanan (`/owner/bookings`):** Konfirmasi, tolak, check-in, check-out, dan pembatalan reservasi.
5. **Kalender Booking (`/owner/calendar`):** Tampilan kalender interaktif per properti dan unit dengan indikator warna status tanggal.
6. **Manajemen Tamu / CRM (`/owner/guests`):** Riwayat tamu, total reservasi, dan total spending dalam Rupiah.
7. **Verifikasi Pembayaran (`/owner/payments`):** Pratinjau bukti transfer tamu, tombol setujui lunas, atau tolak dengan alasan.
8. **Laporan & Export Excel (`/owner/reports`):** Export instan berkas `.xlsx` untuk Laporan Booking, Revenue, Okupansi, Tamu, dan Pembayaran menggunakan SheetJS.
9. **Pengaturan Bisnis (`/owner/settings`):** Profil owner, rekening bank penampung, dan konfigurasi QRIS merchant ID.

---

## 3. Akun Demo Development
Untuk mempermudah pengujian, sistem menyediakan tombol cepat 1-klik di navbar dan halaman login:
- **Owner (Pemilik Properti):**
  - Email: `owner@example.com`
  - Password: `Owner123!`
  - Role: `OWNER`
  - Dashboard: `/owner/dashboard`
- **Guest (Tamu):**
  - Email: `guest@example.com`
  - Password: `Guest123!`
  - Role: `GUEST`
  - Dashboard: `/guest/dashboard`

---

## 4. Tech Stack & Arsitektur
- **Frontend:** React 19, TypeScript, Vite, React Router DOM, Tailwind CSS, Lucide Icons, SheetJS (`xlsx`), `qrcode`.
- **Backend:** Golang (Gin / Fiber RESTful API) dengan Clean Architecture (Handler, Service, Repository, Model, Middleware, Validator, Config).
- **Database:** PostgreSQL 15+ (Kompatibel dengan PostgreSQL Local Docker & Neon PostgreSQL Cloud).
- **Mata Uang:** Disimpan murni numerik integer (e.g. `1850000`) dan diformat di frontend menjadi `Rp1.850.000`.

---

## 5. Menjalankan dengan Docker

```bash
# Clone repository
git clone https://github.com/villare/villare.git
cd villare

# Menjalankan seluruh stack (Frontend, Backend, PostgreSQL)
docker-compose up --build
```
Akses aplikasi:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432`
