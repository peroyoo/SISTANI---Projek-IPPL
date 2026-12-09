
import { useState, useEffect } from "react";
import { useAuth } from "../context/Auth.jsx";
import { auth } from "../api/index.js";
import { go, Alert, Field, InputSandi } from "./ui.jsx";

const EMAIL_VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pesanAuthRamah(
  err,
  fallback = "Terjadi kesalahan. Silakan coba lagi."
) {
  const pesan = String(err?.message || "").toLowerCase();

  if (
    /email.*(sudah|terdaftar|digunakan)|already registered|already exists|email.*exists/.test(
      pesan
    )
  ) {
    return "Email ini sudah terdaftar. Silakan gunakan email lain atau masuk ke akun kamu.";
  }

  if (
    /email.*(tidak ditemukan|belum terdaftar)|user not found|account not found/.test(
      pesan
    )
  ) {
    return "Email belum terdaftar. Periksa kembali atau buat akun terlebih dahulu.";
  }

  if (
    /password|kata sandi|credential|unauthorized|invalid login|incorrect/.test(
      pesan
    )
  ) {
    return "Email atau password belum benar. Periksa kembali data yang kamu masukkan.";
  }

  if (
    /otp|kode verifikasi|verification code|expired|kedaluwarsa/.test(
      pesan
    )
  ) {
    return "Kode OTP salah atau sudah kedaluwarsa. Periksa kembali kode di email.";
  }

  if (
    /network|failed to fetch|fetch failed|koneksi/.test(pesan)
  ) {
    return "Koneksi sedang bermasalah. Periksa internet lalu coba lagi.";
  }

  return fallback;
}

export function FormOtp() {
  const { verifikasiOtp } = useAuth();

  const [langkah, setLangkah] = useState(1);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");

  const [kode, setKode] = useState("");
  const [ingat, setIngat] = useState(true);
  const [pesan, setPesan] = useState("");
  const [memuat, setMemuat] = useState(false);

  const [sisaKirim, setSisaKirim] = useState(0);
  const [sisaBerlaku, setSisaBerlaku] = useState(0);

  useEffect(() => {
    if (sisaKirim <= 0) return;

    const timer = setTimeout(() => {
      setSisaKirim((v) => Math.max(0, v - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [sisaKirim]);

  useEffect(() => {
    if (sisaBerlaku <= 0) return;

    const timer = setTimeout(() => {
      setSisaBerlaku((v) => Math.max(0, v - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [sisaBerlaku]);

  const mintaKode = async (e) => {
    e?.preventDefault?.();
    setPesan("");

    if (nama.trim().length < 2) {
      setPesan("Nama lengkap minimal 2 karakter.");
      return;
    }

    if (!EMAIL_VALID.test(email.trim())) {
      setPesan(
        "Format email belum benar. Contoh: nama@gmail.com."
      );
      return;
    }

    if (password.length < 8) {
      setPesan("Password minimal 8 karakter.");
      return;
    }

    if (password.length > 72) {
      setPesan("Password maksimal 72 karakter.");
      return;
    }

    if (password !== konfirmasi) {
      setPesan("Konfirmasi password tidak sama.");
      return;
    }

    setMemuat(true);

    try {
      const hasil = await auth.otpMinta(
        email.trim().toLowerCase(),
        nama.trim(),
        password
      );

      setEmail(email.trim().toLowerCase());
      setLangkah(2);
      setKode("");

      setSisaBerlaku(
        Number(hasil?.berlaku_detik) || 300
      );

      setSisaKirim(
        Number(hasil?.jeda_kirim_detik) || 60
      );
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Kode OTP belum berhasil dikirim. Periksa kembali data dan coba lagi."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  const cekKode = async (e) => {
    e.preventDefault();
    setPesan("");

    if (!/^\d{6}$/.test(kode)) {
      setPesan("Kode OTP harus terdiri dari 6 angka.");
      return;
    }

    setMemuat(true);

    try {
      const s = await verifikasiOtp(email, kode, ingat);
      go(s.role === "admin" ? "/admin" : "/beranda");
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Pendaftaran belum berhasil. Periksa kode OTP dan coba lagi."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  return (
    <div className="kartu auth-kartu">
      <h2>Daftar Akun Petani</h2>

      <Alert>{pesan}</Alert>

      {langkah === 1 ? (
        <form onSubmit={mintaKode}>
          <Field label="Nama lengkap">
            <input
              type="text"
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                setPesan("");
              }}
              placeholder="Masukkan nama lengkap"
              autoComplete="name"
              required
            />
          </Field>

          <Field label="Alamat email">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setPesan("");
              }}
              placeholder="Contoh: nama@gmail.com"
              autoComplete="email"
              required
            />
          </Field>

          <Field label="Password">
            <InputSandi
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPesan("");
              }}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>

          <Field label="Konfirmasi password">
            <InputSandi
              value={konfirmasi}
              onChange={(e) => {
                setKonfirmasi(e.target.value);
                setPesan("");
              }}
              placeholder="Ulangi password"
              autoComplete="new-password"
              required
            />
          </Field>

          <button
            type="submit"
            className="btn primer penuh"
            disabled={memuat}
          >
            {memuat
              ? "Mengirim..."
              : "Kirim kode OTP ke email"}
          </button>
        </form>
      ) : (
        <form onSubmit={cekKode}>
          <p>
            Kode OTP telah diminta untuk dikirim ke email:
            <strong> {email}</strong>
          </p>

          <p>
            Periksa kotak masuk atau folder Spam. Kode OTP
            berlaku selama 5 menit.
          </p>

          <p className="kecil">
            {sisaBerlaku > 0
              ? `Sisa masa berlaku OTP: ${Math.floor(
                  sisaBerlaku / 60
                )}:${String(sisaBerlaku % 60).padStart(2, "0")}`
              : "Kode OTP sudah kedaluwarsa. Silakan kirim ulang kode OTP."}
          </p>

          <Field label="Kode OTP 6 digit">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={kode}
              onChange={(e) =>
                setKode(
                  e.target.value.replace(/\D/g, "").slice(0, 6)
                )
              }
              placeholder="Masukkan 6 digit OTP"
              autoComplete="one-time-code"
              required
            />
          </Field>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "8px 0 16px",
              lineHeight: 1.2,
            }}
          >
            <input
              type="checkbox"
              checked={ingat}
              onChange={(e) => setIngat(e.target.checked)}
              style={{
                margin: 0,
                flexShrink: 0,
              }}
            />
            Ingat saya
          </label>

          <button
            type="submit"
            className="btn primer penuh"
            disabled={memuat}
          >
            {memuat
              ? "Memverifikasi..."
              : "Verifikasi dan daftar"}
          </button>

          <button
            type="button"
            className="btn sekunder penuh"
            disabled={sisaKirim > 0 || memuat}
            onClick={mintaKode}
          >
            {sisaKirim > 0
              ? `Kirim ulang dalam ${sisaKirim} detik`
              : "Kirim ulang OTP"}
          </button>

          <button
            type="button"
            className="btn sekunder penuh"
            disabled={memuat}
            onClick={() => {
              setLangkah(1);
              setKode("");
              setPesan("");
              setSisaKirim(0);
              setSisaBerlaku(0);
            }}
          >
            Kembali
          </button>
        </form>
      )}
    </div>
  );
}

export function FormMasukPetani() {
  const { masukPetani } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ingat, setIngat] = useState(true);
  const [pesan, setPesan] = useState("");
  const [memuat, setMemuat] = useState(false);

  const [modeLupa, setModeLupa] = useState(false);
  const [tahapLupa, setTahapLupa] = useState(1);

  const [kode, setKode] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setPesan("");

    if (!email.trim()) {
      setPesan("Alamat email wajib diisi.");
      return;
    }

    if (!EMAIL_VALID.test(email.trim())) {
      setPesan(
        "Format email belum benar. Periksa kembali alamat email."
      );
      return;
    }

    if (!password) {
      setPesan("Password wajib diisi.");
      return;
    }

    setMemuat(true);

    try {
      const s = await masukPetani(
        email.trim().toLowerCase(),
        password,
        ingat
      );

      if (s.role !== "petani") {
        setPesan(
          "Akun ini bukan akun Petani. Silakan masuk melalui halaman login yang sesuai."
        );
        return;
      }

      go("/beranda");
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Login belum berhasil. Periksa kembali email dan password kamu."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  const mintaOtpReset = async (e) => {
    e.preventDefault();
    setPesan("");

    if (!email.trim()) {
      setPesan("Alamat email wajib diisi.");
      return;
    }

    if (!EMAIL_VALID.test(email.trim())) {
      setPesan(
        "Format email belum benar. Periksa kembali alamat email."
      );
      return;
    }

    setMemuat(true);

    try {
      const hasil = await auth.lupaPasswordMinta(
        email.trim().toLowerCase()
      );

      setTahapLupa(2);
      setPesan(
        hasil.pesan ||
          "Jika email terdaftar, kode OTP akan dikirim."
      );
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Permintaan OTP belum berhasil. Silakan coba lagi."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  const simpanPasswordBaru = async (e) => {
    e.preventDefault();
    setPesan("");

    if (!/^\d{6}$/.test(kode.trim())) {
      setPesan("Kode OTP harus terdiri dari 6 angka.");
      return;
    }

    if (passwordBaru.length < 8) {
      setPesan("Password baru minimal 8 karakter.");
      return;
    }

    if (passwordBaru.length > 72) {
      setPesan("Password baru maksimal 72 karakter.");
      return;
    }

    if (passwordBaru !== konfirmasi) {
      setPesan("Konfirmasi password tidak sama.");
      return;
    }

    setMemuat(true);

    try {
      const hasil = await auth.lupaPasswordVerifikasi(
        email.trim().toLowerCase(),
        kode.trim(),
        passwordBaru
      );

      setModeLupa(false);
      setTahapLupa(1);
      setPassword("");
      setKode("");
      setPasswordBaru("");
      setKonfirmasi("");

      setPesan(
        hasil.pesan ||
          "Password berhasil diubah. Silakan masuk."
      );
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Password belum berhasil diubah. Periksa kode OTP dan coba lagi."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  if (modeLupa) {
    return (
      <form
        onSubmit={
          tahapLupa === 1
            ? mintaOtpReset
            : simpanPasswordBaru
        }
      >
        <Alert>{pesan}</Alert>

        {tahapLupa === 1 ? (
          <>
            <p>
              Masukkan email yang terdaftar. Kami akan
              mengirimkan kode OTP untuk mengatur ulang password.
            </p>

            <Field label="Alamat email">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setPesan("");
                }}
                placeholder="Contoh: nama@gmail.com"
                autoComplete="email"
                required
              />
            </Field>

            <button
              type="submit"
              className="btn primer penuh"
              disabled={memuat}
            >
              {memuat ? "Mengirim..." : "Kirim kode OTP"}
            </button>
          </>
        ) : (
          <>
            <p>
              Masukkan kode OTP dari email dan buat password
              baru.
            </p>

            <Field label="Kode OTP">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={kode}
                onChange={(e) =>
                  setKode(
                    e.target.value.replace(/\D/g, "").slice(0, 6)
                  )
                }
                placeholder="6 digit kode OTP"
                autoComplete="one-time-code"
                required
              />
            </Field>

            <Field label="Password baru">
              <InputSandi
                value={passwordBaru}
                onChange={(e) => setPasswordBaru(e.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </Field>

            <Field label="Ulangi password baru">
              <InputSandi
                value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)}
                placeholder="Ketik ulang password baru"
                autoComplete="new-password"
                required
              />
            </Field>

            <button
              type="submit"
              className="btn primer penuh"
              disabled={memuat}
            >
              {memuat
                ? "Menyimpan..."
                : "Simpan password baru"}
            </button>
          </>
        )}

        <button
          type="button"
          className="btn sekunder penuh"
          disabled={memuat}
          onClick={() => {
            setModeLupa(false);
            setTahapLupa(1);
            setKode("");
            setPasswordBaru("");
            setKonfirmasi("");
            setPesan("");
          }}
        >
          Kembali ke login
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submit}>
      <Alert>{pesan}</Alert>

      <Field label="Alamat email">
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setPesan("");
          }}
          placeholder="Contoh: nama@gmail.com"
          required
        />
      </Field>

      <Field label="Password">
        <InputSandi
          key={email}
          name="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setPesan("");
          }}
          placeholder="Masukkan password"
          autoComplete="current-password"
          kunciJikaAutofill
          required
        />
      </Field>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          margin: "8px 0 16px",
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          <input
            type="checkbox"
            checked={ingat}
            onChange={(e) => setIngat(e.target.checked)}
            style={{
              margin: 0,
              flexShrink: 0,
            }}
          />
          Ingat saya
        </label>

        <button
          type="button"
          className="btn teks"
          style={{
            padding: 0,
            whiteSpace: "nowrap",
          }}
          onClick={() => {
            setModeLupa(true);
            setTahapLupa(1);
            setPesan("");
          }}
        >
          Lupa Password?
        </button>
      </div>

      <button
        type="submit"
        className="btn primer penuh"
        disabled={memuat}
      >
        {memuat ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}

export function FormAdmin() {
  const { masuk } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ingat, setIngat] = useState(true);
  const [pesan, setPesan] = useState("");
  const [memuat, setMemuat] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setPesan("");

    if (!email.trim()) {
      setPesan("Email admin wajib diisi.");
      return;
    }

    if (!EMAIL_VALID.test(email.trim())) {
      setPesan(
        "Format email belum benar. Periksa kembali alamat email."
      );
      return;
    }

    if (!password) {
      setPesan("Password wajib diisi.");
      return;
    }

    setMemuat(true);

    try {
      const s = await masuk(
        email.trim().toLowerCase(),
        password,
        ingat
      );

      if (s.role !== "admin") {
        setPesan(
          "Akun ini bukan akun Admin. Silakan masuk melalui halaman login Petani."
        );
        return;
      }

      go("/admin");
    } catch (err) {
      setPesan(
        pesanAuthRamah(
          err,
          "Login admin belum berhasil. Periksa kembali email dan password."
        )
      );
    } finally {
      setMemuat(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Alert>{pesan}</Alert>

      <Field label="Email admin">
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setPesan("");
          }}
          placeholder="Masukkan email admin"
          required
        />
      </Field>

      <Field label="Password">
        <InputSandi
          key={email}
          name="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setPesan("");
          }}
          placeholder="Masukkan password"
          autoComplete="current-password"
          kunciJikaAutofill
          required
        />
      </Field>

      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          margin: "8px 0 16px",
          lineHeight: 1.2,
        }}
      >
        <input
          type="checkbox"
          checked={ingat}
          onChange={(e) => setIngat(e.target.checked)}
          style={{
            margin: 0,
            flexShrink: 0,
          }}
        />
        Ingat saya
      </label>

      <button
        type="submit"
        className="btn primer penuh"
        disabled={memuat}
      >
        {memuat ? "Memproses..." : "Masuk sebagai admin"}
      </button>
    </form>
  );
}
