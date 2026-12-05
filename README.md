# SISTANI — Sistem Informasi Pertanian

SISTANI merupakan aplikasi berbasis web yang dikembangkan untuk membantu petani dalam mengelola kebun, memperoleh informasi pertanian, memperkirakan waktu panen, serta mengenali potensi kerusakan tanaman.

Proyek ini dikembangkan secara mandiri dengan mengintegrasikan pengembangan antarmuka, pengalaman pengguna, backend, basis data, dan teknologi machine learning.

## Gambaran Proyek

| Informasi | Keterangan |
|---|---|
| Nama Proyek | SISTANI |
| Jenis Proyek | Proyek Individu |
| Bentuk Aplikasi | Aplikasi Berbasis Web |
| Bidang | Teknologi Pertanian |
| Fokus Utama | Frontend Development dan UI/UX |
| Cakupan Pengembangan | Full-Stack Development |

## Fitur Utama

- **Autentikasi Pengguna:** Registrasi, login, logout, dan pemulihan kata sandi.
- **Pengelolaan Kebun:** Mengelola informasi kebun, tanaman, jenis tanah, dan lokasi kebun.
- **Informasi Cuaca:** Menyediakan informasi cuaca sebagai pendukung kegiatan pertanian.
- **Prediksi Waktu Panen:** Memperkirakan waktu panen berdasarkan informasi tanaman, kebun, dan kondisi lingkungan.
- **Diagnosis Kerusakan Tanaman:** Membantu mengenali potensi kerusakan tanaman melalui teks dan foto.
- **Riwayat Aktivitas:** Menyimpan dan menampilkan riwayat aktivitas serta hasil diagnosis.
- **Layanan Premium:** Mengelola akses terhadap fitur Premium.
- **Dashboard Admin:** Mendukung pengelolaan pengguna dan administrasi layanan Premium.

## Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Bahasa Pemrograman | JavaScript |
| Backend | Python |
| Framework Backend | FastAPI |
| Basis Data | PostgreSQL |
| Containerization | Docker |
| Machine Learning | Scikit-learn |
| Deep Learning | Convolutional Neural Network (CNN) |
| Dokumentasi API | Swagger / OpenAPI |

## Peran dan Kontribusi

Proyek SISTANI dikembangkan secara mandiri. Saya bertanggung jawab atas keseluruhan proses pengembangan aplikasi, mulai dari perancangan antarmuka hingga integrasi sistem.

### 1. Pengembangan Frontend
- Mengembangkan antarmuka aplikasi menggunakan React.js.
- Membuat halaman aplikasi dan komponen antarmuka yang dapat digunakan kembali.
- Mengimplementasikan navigasi dan interaksi pengguna.
- Mengintegrasikan frontend dengan REST API.
- Mengembangkan tampilan responsif untuk berbagai ukuran layar.
- Mengelola alur autentikasi dan status pengguna pada aplikasi.

### 2. Pengembangan UI/UX
- Menyusun struktur halaman dan alur penggunaan aplikasi.
- Merancang navigasi agar pengguna lebih mudah menemukan fitur.
- Menjaga konsistensi tampilan dan komponen antarmuka.
- Memperhatikan kemudahan penggunaan bagi pengguna dengan latar belakang teknis yang beragam.
- Mengembangkan pengalaman penggunaan yang sederhana dan intuitif.

### 3. Backend dan Integrasi Sistem
- Mengembangkan layanan REST API menggunakan FastAPI.
- Mengelola data aplikasi menggunakan PostgreSQL.
- Mengimplementasikan autentikasi dan pembagian hak akses berdasarkan peran pengguna.
- Mengintegrasikan fitur machine learning dan diagnosis kerusakan tanaman.
- Mengonfigurasi Docker untuk menjalankan layanan aplikasi.

## Struktur Proyek

```text
FINAL/
├── README.md
├── docker-compose.yml
├── sistani-backend/
│   ├── app/
│   ├── ml/
│   ├── models_ai/
│   ├── tests/
│   └── requirements.txt
└── sistani-frontendd/
    └── sistani-frontend/
        ├── public/
        ├── src/
        │   ├── api/
        │   ├── components/
        │   ├── context/
        │   ├── lib/
        │   └── pages/
        ├── package.json
        └── vite.config.js
```

**Catatan:** Folder frontend aktif berada di `sistani-frontendd/sistani-frontend/`.

## Panduan Menjalankan Aplikasi

### Persyaratan
- Git
- Docker Desktop

### 1. Mengunduh Proyek

```bash
git clone <URL-REPOSITORY-GITHUB>
cd <FOLDER-PROYEK>
```

### 2. Konfigurasi Environment

Siapkan konfigurasi lingkungan aplikasi sesuai kebutuhan, seperti koneksi basis data, kunci keamanan, dan layanan eksternal.

**Penting:** Jangan mengunggah file `.env`, kata sandi, API key, maupun informasi rahasia lainnya ke repository GitHub yang bersifat publik.

### 3. Menjalankan Aplikasi

```bash
docker compose up -d --build
```

### 4. Memeriksa Container

```bash
docker compose ps
```

### 5. Mengakses Aplikasi

| Layanan | Alamat |
|---|---|
| Frontend | http://localhost:3000 |
| Dokumentasi API Backend | http://localhost:8000/docs |

## Catatan Pengembangan

SISTANI masih melalui tahap pengembangan, pengujian, dan penyempurnaan. Hasil prediksi panen dan diagnosis kerusakan tanaman memerlukan evaluasi lebih lanjut menggunakan data dan pengujian yang sesuai sebelum digunakan sebagai dasar pengambilan keputusan di lapangan.

## Status Proyek

Aplikasi masih dalam tahap pengembangan dan pengujian. Fitur serta komponen sistem dapat mengalami perubahan seiring proses penyempurnaan.

## Lisensi

Lisensi proyek belum ditentukan.