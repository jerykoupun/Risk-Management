# Siladen Resort Engineering Risk Dashboard

Dashboard berbasis web untuk membantu tim engineering Siladen Resort memantau inventaris aset, memetakan risiko, mengelola kontrol mitigasi, dan menjadwalkan pemeliharaan. Aplikasi ini menyatukan data aset, kerentanan, ancaman, kontrol, serta jadwal maintenance agar pengambilan keputusan risiko dapat dilakukan lebih cepat dan terstruktur.

## Daftar Isi

- [Prasyarat](#prasyarat)
- [Instalasi dan Penyiapan](#instalasi-dan-penyiapan)
- [Menjalankan di Lokal](#menjalankan-di-lokal)
- [Penggunaan](#penggunaan)
- [Dokumentasi Fitur](#dokumentasi-fitur)
- [Struktur Proyek](#struktur-proyek)
- [Kontribusi](#kontribusi)
- [Lisensi](#lisensi)

## Prasyarat

Pastikan perangkat berikut sudah terpasang sebelum menjalankan proyek:

- Node.js 18 atau lebih baru
- npm 9 atau lebih baru
- MySQL Server 8 atau MariaDB yang kompatibel
- Git, jika ingin melakukan clone repository
- Browser modern seperti Chrome, Edge, Firefox, atau Safari

## Instalasi dan Penyiapan

1. Clone repository atau buka folder proyek ini.

   ```bash
   git clone <url-repository>
   cd "Sistem Dashboard"
   ```

2. Instal seluruh dependency.

   ```bash
   npm install
   ```

3. Jalankan aplikasi dalam mode development.

   ```bash
   npm run dev
   ```

4. Buka alamat yang ditampilkan oleh Vite di terminal, biasanya:

   ```text
   http://localhost:5173
   ```

## Menjalankan di Lokal

Jalankan aplikasi secara lokal dengan urutan berikut: database, backend, lalu UI/frontend.

### 1. Jalankan Database MySQL

Pastikan service MySQL sudah aktif.

Jika menggunakan macOS dengan Homebrew:

```bash
brew services start mysql
```

Jika menggunakan XAMPP, MAMP, atau Laragon, aktifkan service MySQL dari aplikasi tersebut.

Cek koneksi MySQL:

```bash
mysql -u root -p
```

Jika user `root` tidak memakai password, cukup tekan Enter saat diminta password.

### 2. Jalankan Backend

Masuk ke folder backend:

```bash
cd backend
```

Instal dependency backend:

```bash
npm install
```

Buat file environment backend:

```bash
cp .env.example .env
```

Sesuaikan isi `backend/.env` dengan konfigurasi database lokal. Contoh:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=siladen_risk_db

PORT=3001
FRONTEND_URL=http://localhost:5173
JWT_SECRET=change-this-super-secret-key

ADMIN_EMAIL=admin@siladen.com
ADMIN_PASSWORD=password
TECH_EMAIL=tech@siladen.com
TECH_PASSWORD=password
```

Buat database, tabel, dan data awal:

```bash
npm run setup
```

Jalankan backend API:

```bash
npm run dev
```

Backend berjalan di:

```text
http://localhost:3001
```

Cek backend:

```bash
curl http://localhost:3001/api/health
```

Output yang diharapkan:

```json
{
  "status": "ok",
  "service": "Siladen Risk Dashboard API"
}
```

### 3. Jalankan UI / Frontend

Buka terminal baru, lalu masuk ke root proyek:

```bash
cd "Sistem Dashboard"
```

Instal dependency frontend:

```bash
npm install
```

Opsional: buat file `.env` di root proyek agar frontend mengarah ke backend lokal:

```env
VITE_API_URL=http://localhost:3001
```

Jalankan UI:

```bash
npm run dev
```

Frontend berjalan di:

```text
http://localhost:5173
```

### Ringkasan Syntax

Terminal 1 untuk database:

```bash
brew services start mysql
```

Terminal 2 untuk backend:

```bash
cd backend
npm install
cp .env.example .env
npm run setup
npm run dev
```

Terminal 3 untuk UI:

```bash
npm install
npm run dev
```

## Penggunaan

### Menjalankan Aplikasi

Gunakan perintah berikut untuk menjalankan server pengembangan:

```bash
npm run dev
```

Jika berhasil, terminal akan menampilkan output sejenis:

```text
VITE ready in <waktu> ms
Local: http://localhost:5173/
```

### Login Demo

Aplikasi menyediakan dua akun demo untuk menguji perbedaan akses pengguna.

| Peran | Email | Password | Akses |
| --- | --- | --- | --- |
| Admin / Head of Engineering | `admin@siladen.com` | `password` | Dashboard, inventaris aset, manajemen risiko, pemetaan risiko, maintenance |
| Technician | `tech@siladen.com` | `password` | Dashboard teknisi dan maintenance |

### Build Produksi

Untuk membuat versi produksi:

```bash
npm run build
```

Untuk menjalankan hasil build secara lokal:

```bash
npm run preview
```

## Dokumentasi Fitur

Proyek ini terdiri dari frontend React + Vite dan backend Express + MySQL. Data awal dapat dibuat melalui script `npm run setup` di folder `backend`, sedangkan frontend berkomunikasi ke backend melalui `VITE_API_URL`.

Fitur utama:

- **Autentikasi demo**: login berbasis role admin dan technician.
- **Dashboard risiko**: menampilkan ringkasan jumlah aset, ancaman, kontrol aktif, nilai aset, grafik kategori, dan daftar aset berisiko tinggi.
- **Inventaris aset**: pengelolaan data aset engineering seperti AC, peralatan dapur, komputer, generator, data, reputasi, dan human capital.
- **Manajemen risiko**: pencatatan aset, kerentanan, ancaman, kontrol, serta hubungan antar data risiko.
- **Pemetaan risiko**: visualisasi risk mapping untuk membantu melihat prioritas mitigasi.
- **Maintenance**: daftar jadwal pemeliharaan, status pekerjaan, prioritas, dan penanggung jawab.
- **Ekspor laporan PDF**: dashboard admin dapat diekspor menjadi file PDF.

Rute utama aplikasi:

| Rute | Deskripsi | Hak Akses |
| --- | --- | --- |
| `/login` | Halaman login | Publik |
| `/` | Dashboard utama | Admin dan technician |
| `/inventory` | Inventaris aset | Admin |
| `/risk-management` | Manajemen data risiko | Admin |
| `/mapping` | Pemetaan risiko | Admin |
| `/maintenance` | Jadwal pemeliharaan | Admin dan technician |

## Struktur Proyek

```text
.
├── src/
│   ├── app/
│   │   ├── components/     # Komponen layout, guard, dan UI
│   │   ├── context/        # AuthContext dan DataContext
│   │   ├── data/           # Data awal/mock data
│   │   ├── pages/          # Halaman aplikasi
│   │   ├── services/       # Service API
│   │   ├── utils/          # Utilitas perhitungan risiko dan kalender maintenance
│   │   └── routes.tsx      # Konfigurasi routing
│   ├── styles/             # CSS, Tailwind, font, dan theme
│   └── main.tsx            # Entry point React
├── index.html
├── package.json
├── package-lock.json
└── vite.config.ts
```

## Kontribusi

Ikuti panduan berikut jika ingin berkontribusi:

1. Buat branch baru dari branch utama.

   ```bash
   git checkout -b fitur/nama-fitur
   ```

2. Pastikan perubahan fokus pada satu fitur atau satu perbaikan.
3. Jalankan aplikasi dan pastikan tidak ada error di browser maupun terminal.
4. Jika menambahkan fitur baru, sertakan penjelasan singkat di README atau dokumentasi terkait.
5. Gunakan pesan commit yang jelas, misalnya:

   ```bash
   git commit -m "Tambah fitur filter jadwal maintenance"
   ```

6. Kirim Pull Request dengan ringkasan perubahan, cara pengujian, dan catatan risiko jika ada.

Untuk laporan bug, sertakan:

- Langkah reproduksi
- Hasil yang diharapkan
- Hasil aktual
- Screenshot atau pesan error jika tersedia
- Informasi browser dan versi Node.js

## Lisensi

Dibuat oleh Kelompok 1 Risk Management dengan anggota 

1. Jery Marten Koupun
2. Maria Invi Masikome
3. Clifford Noya
