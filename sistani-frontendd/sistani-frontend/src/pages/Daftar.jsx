
import { FormOtp } from "../components/Otp.jsx";
import { Ikon, Logo } from "../components/ui.jsx";

export default function Daftar() {
  return (
    <div className="publik">
      <header className="pub-atas">
        <Logo href="#/" />

        <a
          className="ikon-tombol"
          href="#/"
          aria-label="Kembali ke beranda"
        >
          <Ikon n="kiri" />
        </a>
      </header>

      <main className="auth-isi auth-split">
        <div className="auth-split-gambar">
          <img src="/daftar-petani.png" alt="Petani membajak sawah dengan kerbau" />
        </div>

        <div className="auth-split-form auth-daftar">
          <div className="kartu auth-kartu">
            <h2>Buat akun SISTANI</h2>
            <p className="redup">
              Daftarkan diri sebagai petani dan mulai kelola lahan Anda.
            </p>
            <FormOtp />
          </div>

          <p className="auth-pindah">
            Sudah punya akun? <a href="#/masuk">Masuk ke akun</a>
          </p>
        </div>
      </main>
    </div>
  );
}
