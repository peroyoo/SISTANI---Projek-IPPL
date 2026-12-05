import { Footer, Logo } from "../components/ui.jsx";

function BingkaiInfo({ judul, deskripsi, children }) {
  return (
    <div className="publik halaman-info">
      <header className="info-header">
        <Logo href="#/" />
        <button
          type="button"
          className="info-kembali"
          onClick={() => {
            if (window.history.length > 1) window.history.back();
            else window.location.hash = "/";
          }}
        >
          ← Kembali
        </button>
      </header>
      <main className="info-isi">
        <div className="judul-halaman">
          <p className="eyebrow">INFORMASI SISTANI</p>
          <h1>{judul}</h1>
          <p>{deskripsi}</p>
        </div>
        <section className="kartu info-konten">{children}</section>
      </main>
      <Footer />
    </div>
  );
}

export function FAQ() {
  return (
    <BingkaiInfo judul="Pertanyaan Umum" deskripsi="Temukan jawaban atas pertanyaan seputar penggunaan SISTANI.">
      <div className="info-tanya">
        <details>
          <summary>Apakah hasil diagnosis penyakit tanaman selalu akurat?</summary>
          <p>Hasil diagnosis merupakan bantuan awal berdasarkan foto atau gejala yang diberikan. Hasilnya tidak selalu tepat, sehingga pemeriksaan langsung oleh penyuluh atau ahli pertanian tetap disarankan.</p>
        </details>
        <details>
          <summary>Bagaimana prediksi waktu panen bekerja?</summary>
          <p>SISTANI menggunakan informasi tanaman, tanggal tanam, jenis tanah, dan informasi cuaca untuk memperkirakan waktu panen. Hasilnya berupa estimasi dan dapat berubah mengikuti kondisi tanaman serta lingkungan.</p>
        </details>
        <details>
          <summary>Apa perbedaan akun biasa dan Premium?</summary>
          <p>Akun biasa dapat menggunakan fitur pencatatan kebun, prediksi panen, dan laporan kerusakan berbasis teks. Premium menyediakan fitur tambahan berupa deteksi penyakit tanaman melalui foto.</p>
        </details>
        <details>
          <summary>Bagaimana cara mengaktifkan Premium?</summary>
          <p>Pilih paket Premium melalui aplikasi, ikuti petunjuk pembayaran, lalu kirim informasi referensi transaksi. Aktivasi dilakukan setelah pembayaran diperiksa dan disetujui oleh admin.</p>
        </details>
      </div>
    </BingkaiInfo>
  );
}

export function Kontak() {
  return (
    <BingkaiInfo judul="Hubungi Kami" deskripsi="Ada pertanyaan, kendala, atau saran? Silakan hubungi tim SISTANI.">
      <h2>Kontak resmi</h2>
      <p>Untuk pertanyaan dan bantuan terkait layanan SISTANI, silakan kirim email ke alamat berikut:</p>
      <p><a href="mailto:sistani.official@gmail.com">sistani.official@gmail.com</a></p>
      <p>Sertakan penjelasan kendala atau pertanyaan agar kami dapat memahami kebutuhan Anda.</p>
    </BingkaiInfo>
  );
}

export function Privasi() {
  return (
    <BingkaiInfo judul="Kebijakan Privasi" deskripsi="Informasi mengenai data yang digunakan dalam layanan SISTANI.">
      <h2>1. Informasi yang dikumpulkan</h2>
      <p>SISTANI dapat memproses informasi akun seperti nama, alamat email, nomor WhatsApp, dan foto profil. SISTANI juga memproses data kebun, jenis tanaman, tanggal tanam, jenis tanah, lokasi yang dimasukkan, foto tanaman, gejala, hasil diagnosis, serta informasi transaksi Premium.</p>
      <h2>2. Penggunaan informasi</h2>
      <p>Informasi digunakan untuk mengelola akun, menyediakan fitur pencatatan kebun, membantu prediksi panen, memproses diagnosis tanaman, mengelola riwayat, dan memeriksa pengajuan Premium.</p>
      <h2>3. Keamanan akun</h2>
      <p>Pengguna bertanggung jawab menjaga kerahasiaan kata sandi dan akses ke akun masing-masing. Kata sandi akun disimpan dalam bentuk hash, bukan sebagai teks biasa.</p>
      <h2>4. Penggunaan dan pembagian data</h2>
      <p>Data digunakan untuk menjalankan fungsi layanan SISTANI. Data transaksi Premium dapat diperiksa oleh admin untuk keperluan verifikasi. Jangan mengirimkan informasi pribadi yang tidak diperlukan.</p>
      <h2>5. Pengelolaan data</h2>
      <p>Pengguna dapat menghubungi SISTANI melalui email resmi untuk menyampaikan pertanyaan atau permintaan terkait informasi akun dan data yang digunakan.</p>
      <h2>6. Perubahan kebijakan</h2>
      <p>Kebijakan ini dapat diperbarui apabila terdapat perubahan pada fitur atau cara kerja layanan. Perubahan akan ditampilkan pada halaman ini.</p>
      <h2>7. Kontak</h2>
      <p>Pertanyaan mengenai kebijakan privasi dapat dikirim ke <a href="mailto:sistani.official@gmail.com">sistani.official@gmail.com</a>.</p>
    </BingkaiInfo>
  );
}

export function Syarat() {
  return (
    <BingkaiInfo judul="Syarat & Ketentuan" deskripsi="Ketentuan penggunaan platform SISTANI.">
      <h2>1. Penggunaan layanan</h2>
      <p>SISTANI merupakan platform pendukung informasi pertanian. Pengguna wajib menggunakan layanan secara wajar dan tidak melakukan tindakan yang mengganggu sistem atau pengguna lain.</p>
      <h2>2. Akun pengguna</h2>
      <p>Pengguna bertanggung jawab atas kebenaran informasi yang diberikan saat membuat akun serta menjaga keamanan akses akunnya.</p>
      <h2>3. Informasi dan hasil prediksi</h2>
      <p>Informasi diagnosis dan prediksi panen merupakan estimasi untuk membantu pengguna. Hasil dapat berbeda dari kondisi nyata dan tidak menggantikan pemeriksaan langsung atau saran tenaga ahli pertanian.</p>
      <h2>4. Foto dan data kebun</h2>
      <p>Pengguna hanya boleh mengunggah foto dan memasukkan data yang berhak digunakan. Pengguna bertanggung jawab atas isi informasi yang dikirimkan melalui platform.</p>
      <h2>5. Layanan Premium</h2>
      <p>Fitur Premium dapat digunakan setelah pengajuan pembayaran diperiksa dan disetujui oleh admin. Pengguna harus memberikan informasi transaksi yang benar saat mengajukan aktivasi.</p>
      <h2>6. Perubahan layanan</h2>
      <p>Fitur, informasi, dan ketentuan SISTANI dapat diperbarui sesuai pengembangan layanan.</p>
      <h2>7. Kontak</h2>
      <p>Jika memiliki pertanyaan mengenai ketentuan ini, hubungi <a href="mailto:sistani.official@gmail.com">sistani.official@gmail.com</a>.</p>
    </BingkaiInfo>
  );
}

