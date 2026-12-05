
import { useState, useEffect } from "react";
import { useAuth } from "../context/Auth.jsx";
import { auth } from "../api/index.js";
import { go, Alert, Field, InputSandi } from "./ui.jsx";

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
  const [sisa, setSisa] = useState(0);

  useEffect(() => {
    if (sisa <= 0) return;
    const timer = setTimeout(() => setSisa((v) => v - 1), 1000);
    return () => clearTimeout(timer);
  }, [sisa]);

  const mintaKode = async (e) => {
    e?.preventDefault?.();
    setPesan("");

    if (!nama.trim()) {
      setPesan("Nama wajib diisi.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setPesan("Masukkan alamat email yang valid.");
      return;
    }

    if (password.length < 8) {
      setPesan("Password minimal 8 karakter.");
      return;
    }

    if (password !== konfirmasi) {
      setPesan("Konfirmasi password tidak sama.");
      return;
    }

    setMemuat(true);

    try {
      await auth.otpMinta(email.trim().toLowerCase(), nama.trim(), password);
      setEmail(email.trim().toLowerCase());
      setLangkah(2);
      setKode("");
      setSisa(60);
    } catch (err) {
      setPesan(err.message || "Gagal mengirim kode OTP.");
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
      setPesan(err.message || "Kode OTP salah atau kedaluwarsa.");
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
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Masukkan nama lengkap"
              required
            />
          </Field>

          <Field label="Alamat email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Contoh: nama@gmail.com"
              required
            />
          </Field>

          <Field label="Password">
            <InputSandi
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Field>

          <Field label="Konfirmasi password">
            <InputSandi
              value={konfirmasi}
              onChange={(e) => setKonfirmasi(e.target.value)}
              placeholder="Ulangi password"
              autoComplete="new-password"
              required
            />
          </Field>

          <button type="submit" className="btn primer penuh" disabled={memuat}>
            {memuat ? "Mengirim..." : "Kirim kode OTP ke email"}
          </button>
        </form>
      ) : (
        <form onSubmit={cekKode}>
          <p>
            Kode OTP telah diminta untuk dikirim ke email:
            <strong> {email}</strong>
          </p>
          <p>Periksa kotak masuk atau folder Spam. Kode berlaku 5 menit.</p>

          <Field label="Kode OTP 6 digit">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={kode}
              onChange={(e) =>
                setKode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Masukkan 6 digit OTP"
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

          <button type="submit" className="btn primer penuh" disabled={memuat}>
            {memuat ? "Memverifikasi..." : "Verifikasi dan daftar"}
          </button>

          <button
            type="button"
            className="btn sekunder penuh"
            disabled={sisa > 0 || memuat}
            onClick={mintaKode}
          >
            {sisa > 0 ? `Kirim ulang (${sisa} detik)` : "Kirim ulang OTP"}
          </button>

          <button
            type="button"
            className="btn sekunder penuh"
            disabled={memuat}
            onClick={() => {
              setLangkah(1);
              setKode("");
              setPesan("");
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
    setMemuat(true);

    try {
      const s = await masukPetani(
        email.trim().toLowerCase(),
        password,
        ingat
      );
      go(s.role === "petani" ? "/beranda" : "/masuk");
    } catch (err) {
      setPesan(err.message || "Email atau password salah.");
    } finally {
      setMemuat(false);
    }
  };

  const mintaOtpReset = async (e) => {
    e.preventDefault();
    setPesan("");
    setMemuat(true);

    try {
      const hasil = await auth.lupaPasswordMinta(email.trim().toLowerCase());
      setTahapLupa(2);
      setPesan(hasil.pesan || "Jika email terdaftar, kode OTP akan dikirim.");
    } catch (err) {
      setPesan(err.message || "Gagal meminta kode OTP.");
    } finally {
      setMemuat(false);
    }
  };

  const simpanPasswordBaru = async (e) => {
    e.preventDefault();
    setPesan("");

    if (passwordBaru.length < 8) {
      setPesan("Password baru minimal 8 karakter.");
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
      setPesan(hasil.pesan || "Password berhasil diubah. Silakan masuk.");
    } catch (err) {
      setPesan(err.message || "Kode OTP salah atau sudah kedaluwarsa.");
    } finally {
      setMemuat(false);
    }
  };

  if (modeLupa) {
    return (
      <form onSubmit={tahapLupa === 1 ? mintaOtpReset : simpanPasswordBaru}>
        <Alert>{pesan}</Alert>

        {tahapLupa === 1 ? (
          <>
            <p>
              Masukkan email yang terdaftar. Kami akan mengirimkan kode OTP
              untuk mengatur ulang password.
            </p>

            <Field label="Alamat email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Contoh: nama@gmail.com"
                required
              />
            </Field>

            <button type="submit" className="btn primer penuh" disabled={memuat}>
              {memuat ? "Mengirim..." : "Kirim kode OTP"}
            </button>
          </>
        ) : (
          <>
            <p>Masukkan kode OTP dari email dan buat password baru.</p>

            <Field label="Kode OTP">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={kode}
                onChange={(e) => setKode(e.target.value.replace(/\D/g, ""))}
                placeholder="6 digit kode OTP"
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

            <button type="submit" className="btn primer penuh" disabled={memuat}>
              {memuat ? "Menyimpan..." : "Simpan password baru"}
            </button>
          </>
        )}

        <button
          type="button"
          className="btn sekunder penuh"
          onClick={() => {
            setModeLupa(false);
            setTahapLupa(1);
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
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Contoh: nama@gmail.com"
          required
        />
      </Field>

      <Field label="Password">
        <InputSandi
          key={email}
          name="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
            style={{ margin: 0, flexShrink: 0 }}
          />
          Ingat saya
        </label>

        <button
          type="button"
          className="btn teks"
          style={{ padding: 0, whiteSpace: "nowrap" }}
          onClick={() => {
            setModeLupa(true);
            setTahapLupa(1);
            setPesan("");
          }}
        >
          Lupa Password?
        </button>
      </div>

      <button type="submit" className="btn primer penuh" disabled={memuat}>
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
    setMemuat(true);

    try {
      const s = await masuk(email.trim(), password, ingat);
      go(s.role === "admin" ? "/admin" : "/beranda");
    } catch (err) {
      setPesan(err.message || "Email atau password salah.");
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
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </Field>

      <Field label="Password">
        <InputSandi
          key={email}
          name="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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

      <button type="submit" className="btn primer penuh" disabled={memuat}>
        {memuat ? "Memproses..." : "Masuk sebagai admin"}
      </button>
    </form>
  );
}
