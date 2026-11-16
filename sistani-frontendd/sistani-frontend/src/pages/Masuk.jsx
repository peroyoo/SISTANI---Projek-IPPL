
import { useState } from "react";
import { Ikon, Logo } from "../components/ui.jsx";
import { FormMasukPetani, FormAdmin } from "../components/Otp.jsx";

export default function Masuk() {
  const [modeAdmin, setModeAdmin] = useState(false);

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
          <img src="/tanam.jpg" alt="Petani sedang menanam padi" />
        </div>

        <div className="auth-split-form">
          {modeAdmin ? (
            <div className="kartu auth-kartu">
              <p className="eyebrow">Area administrator</p>
              <h2>Masuk Admin</h2>
              <p className="redup">
                Masuk menggunakan email dan kata sandi admin.
              </p>
              <FormAdmin />
            </div>
          ) : (
            <div className="kartu auth-kartu">
              <h2>Halo, selamat datang!</h2>
              <p className="redup">
                Masuk ke akun SISTANI untuk melanjutkan aktivitas pertanian.
              </p>
              <FormMasukPetani />
            </div>
          )}

          <p className="auth-pindah">
            {modeAdmin
              ? "Ingin masuk sebagai petani? "
              : "Belum punya akun? "}
            {modeAdmin ? (
              <button type="button" onClick={() => setModeAdmin(false)}>
                Masuk sebagai petani
              </button>
            ) : (
              <a href="#/daftar">Daftar sekarang</a>
            )}
          </p>

          {!modeAdmin && (
            <p className="auth-pindah">
              Anda administrator?{" "}
              <button type="button" onClick={() => setModeAdmin(true)}>
                Masuk sebagai admin
              </button>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
