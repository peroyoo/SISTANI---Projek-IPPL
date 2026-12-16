
import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { auth } from "../api/index.js";
import { useAuth } from "../context/Auth.jsx";
import {
  Alert,
  Field,
  InputSandi,
  Judul,
  Memuat,
  Portal,
  toast,
} from "../components/ui.jsx";
import { inisial, tanggalPendek } from "../lib/format.js";
import { API_URL, FORMAT_FOTO, MAKS_FOTO_MB } from "../lib/config.js";

function gambarDariUrl(url) {
  return new Promise((resolve, reject) => {
    const gambar = new Image();
    gambar.onload = () => resolve(gambar);
    gambar.onerror = reject;
    gambar.src = url;
  });
}

async function buatHasilCrop(url, area) {
  const gambar = await gambarDariUrl(url);
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;

  const ctx = canvas.getContext("2d");
  ctx.drawImage(
    gambar,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    512,
    512
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Gagal memproses foto."));
        resolve(new File([blob], "foto-profil.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.92
    );
  });
}

function pesanRamahAkun(
  err,
  fallback = "Terjadi kesalahan. Silakan coba lagi."
) {
  const pesan = String(err?.message || "").toLowerCase();

  if (
    /email.*(sudah|terdaftar|digunakan)|already registered|already exists|email.*exists|email.*in use/.test(pesan)
  ) {
    return "Email ini sudah digunakan oleh akun lain. Gunakan email yang berbeda.";
  }

  if (
    /value is not a valid email|email address|email.*valid|valid.*email|@-sign/.test(pesan)
  ) {
    return "Format email belum benar. Periksa kembali email yang dimasukkan.";
  }

  if (/expired|kedaluwarsa|sudah habis masa berlaku/.test(pesan)) {
    return "Kode OTP sudah kedaluwarsa. Silakan minta kode OTP yang baru.";
  }

  if (/otp|kode verifikasi|verification code|kode.*tidak valid|kode.*salah/.test(pesan)) {
    return "Kode OTP yang dimasukkan belum benar. Periksa kembali kode di email.";
  }

  if (
    /kata sandi lama|password lama|current password|incorrect password|wrong password|invalid password/.test(pesan)
  ) {
    return "Kata sandi lama yang kamu masukkan belum benar.";
  }

  if (/tidak dapat terhubung|network|failed to fetch|fetch failed/.test(pesan)) {
    return "Koneksi sedang bermasalah. Periksa internet lalu coba lagi.";
  }

  return fallback;
}

function formatWaktu(detik) {
  return `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, "0")}`;
}

export default function Akun() {
  const { sesi, premium, keluar, perbaruiSesi } = useAuth();

  const [u, setU] = useState(null);
  const [galat, setGalat] = useState("");
  const [umum, setUmum] = useState("");

  const [kirimProfil, setKirimProfil] = useState(false);
  const [kirimFoto, setKirimFoto] = useState(false);
  const [kirimSandi, setKirimSandi] = useState(false);

  const [profil, setProfil] = useState({ nama: "", email: "" });
  const [errorProfil, setErrorProfil] = useState({});
  const [f, setF] = useState({ lama: "", baru: "", ulang: "" });
  const [g, setG] = useState({});

  const [emailOtp, setEmailOtp] = useState(false);
  const [emailKode, setEmailKode] = useState("");
  const [verifikasiEmail, setVerifikasiEmail] = useState(false);

  const [passwordOtp, setPasswordOtp] = useState(false);
  const [passwordKode, setPasswordKode] = useState("");
  const [passwordTerverifikasi, setPasswordTerverifikasi] = useState(false);

  const [emailBerlaku, setEmailBerlaku] = useState(0);
  const [emailJeda, setEmailJeda] = useState(0);

  const [passwordBerlaku, setPasswordBerlaku] = useState(0);
  const [passwordJeda, setPasswordJeda] = useState(0);

  const [menuFoto, setMenuFoto] = useState(false);
  const [konfirmasiHapusFoto, setKonfirmasiHapusFoto] = useState(false);
  const [lihatFoto, setLihatFoto] = useState(false);
  const [halamanAkun, setHalamanAkun] = useState("utama");

  const [fotoSumber, setFotoSumber] = useState("");
  const [bukaEditor, setBukaEditor] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaCrop, setAreaCrop] = useState(null);

  const [bukaKamera, setBukaKamera] = useState(false);
  const [errorKamera, setErrorKamera] = useState("");

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const admin = sesi?.role === "admin";

  useEffect(() => {
    auth.saya()
      .then((data) => {
        setU(data);
        setProfil({
          nama: data.nama || "",
          email: data.email || "",
        });
      })
      .catch((e) => {
        setGalat(
          pesanRamahAkun(
            e,
            "Informasi akun belum dapat dimuat. Silakan muat ulang halaman."
          )
        );
      });
  }, []);

  // Hitung mundur masa berlaku dan jeda kirim ulang OTP email.
  useEffect(() => {
    if (emailBerlaku <= 0 && emailJeda <= 0) return;

    const timer = setTimeout(() => {
      setEmailBerlaku((v) => Math.max(0, v - 1));
      setEmailJeda((v) => Math.max(0, v - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [emailBerlaku, emailJeda]);

  // Hitung mundur masa berlaku dan jeda kirim ulang OTP kata sandi.
  useEffect(() => {
    if (passwordBerlaku <= 0 && passwordJeda <= 0) return;

    const timer = setTimeout(() => {
      setPasswordBerlaku((v) => Math.max(0, v - 1));
      setPasswordJeda((v) => Math.max(0, v - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [passwordBerlaku, passwordJeda]);

  useEffect(() => {
    return () => {
      if (fotoSumber) URL.revokeObjectURL(fotoSumber);
    };
  }, [fotoSumber]);

  useEffect(() => {
    if (!bukaKamera) return;

    let aktif = true;

    async function mulaiKamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Browser tidak mendukung akses kamera.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });

        if (!aktif) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        setErrorKamera(
          err.name === "NotAllowedError"
            ? "Izin kamera ditolak. Izinkan akses kamera pada browser."
            : err.message || "Kamera tidak dapat dibuka."
        );
      }
    }

    mulaiKamera();

    return () => {
      aktif = false;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [bukaKamera]);

  const ubahProfilInput = (k) => (e) => {
    setProfil((sebelumnya) => ({
      ...sebelumnya,
      [k]: e.target.value,
    }));

    setErrorProfil((sebelumnya) => ({
      ...sebelumnya,
      [k]: "",
    }));
  };

  const ubahSandiInput = (k) => (e) => {
    setF((sebelumnya) => ({
      ...sebelumnya,
      [k]: e.target.value,
    }));

    setG((sebelumnya) => ({
      ...sebelumnya,
      [k]: "",
    }));
  };

  const simpanProfil = async (e) => {
    e.preventDefault();

    const x = {};

    if (halamanAkun === "nama") {
      if (profil.nama.trim().length < 2) {
        x.nama = "Nama minimal 2 karakter.";
      }
    }

    if (halamanAkun === "email") {
      const emailBaru = profil.email.trim().toLowerCase();
      const emailLama = (u.email || "").trim().toLowerCase();

      if (!emailBaru) {
        x.email = "Email baru wajib diisi.";
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBaru)) {
        x.email = "Format email belum benar. Contoh: nama@email.com.";
      } else if (emailBaru === emailLama) {
        x.email = "Email baru harus berbeda dari email yang sedang digunakan.";
      }
    }

    setErrorProfil(x);
    setUmum("");

    if (Object.keys(x).length) return;

    if (halamanAkun === "email" && emailJeda > 0) {
      setUmum(
        `Tunggu ${emailJeda} detik lagi sebelum meminta OTP baru.`
      );
      return;
    }

    setKirimProfil(true);

    try {
      if (halamanAkun === "email") {
        const emailBaru = profil.email.trim().toLowerCase();

        const hasil = await auth.otpEmailMinta(
          profil.nama.trim(),
          emailBaru
        );

        setEmailOtp(true);
        setEmailKode("");
        setEmailBerlaku(Number(hasil?.berlaku_detik) || 300);
        setEmailJeda(Number(hasil?.jeda_kirim_detik) || 60);

        toast("Kode OTP dikirim ke email baru. Periksa kotak masuk email.");
      } else {
        const hasil = await auth.ubahProfil(profil.nama.trim());

        setU(hasil);
        perbaruiSesi(hasil);

        setProfil({
          nama: hasil.nama || "",
          email: hasil.email || "",
        });

        toast("Nama profil berhasil diperbarui.");
        setHalamanAkun("utama");
      }
    } catch (err) {
      setUmum(
        pesanRamahAkun(
          err,
          halamanAkun === "email"
            ? "Kode OTP belum dapat dikirim. Periksa kembali email dan coba lagi."
            : "Nama belum berhasil diperbarui. Silakan coba lagi."
        )
      );
    } finally {
      setKirimProfil(false);
    }
  };

  const kirimUlangEmailOtp = async () => {
    if (emailJeda > 0 || kirimProfil || verifikasiEmail) return;

    setKirimProfil(true);
    setUmum("");

    try {
      const hasil = await auth.otpEmailMinta(
        profil.nama.trim(),
        profil.email.trim().toLowerCase()
      );

      setEmailKode("");
      setEmailBerlaku(Number(hasil?.berlaku_detik) || 300);
      setEmailJeda(Number(hasil?.jeda_kirim_detik) || 60);

      toast("OTP baru berhasil dikirim ke email.");
    } catch (err) {
      setUmum(
        pesanRamahAkun(
          err,
          "OTP belum dapat dikirim ulang. Silakan coba lagi."
        )
      );
    } finally {
      setKirimProfil(false);
    }
  };

  const verifikasiEmailBaru = async (e) => {
    e.preventDefault();
    setUmum("");

    if (emailBerlaku <= 0) {
      setUmum(
        "Kode OTP sudah kedaluwarsa. Silakan kirim ulang OTP untuk mendapatkan kode baru."
      );
      return;
    }

    if (!/^\d{6}$/.test(emailKode)) {
      setUmum("Kode OTP harus terdiri dari 6 angka.");
      return;
    }

    setVerifikasiEmail(true);

    try {
      const hasil = await auth.otpEmailVerifikasi(
        profil.email.trim().toLowerCase(),
        emailKode
      );

      setU(hasil);
      perbaruiSesi(hasil);

      setProfil({
        nama: hasil.nama || "",
        email: hasil.email || "",
      });

      setEmailOtp(false);
      setEmailKode("");
      setEmailBerlaku(0);

      toast("Email dan nama profil berhasil diperbarui.");
      setHalamanAkun("utama");
    } catch (err) {
      setUmum(
        pesanRamahAkun(
          err,
          "Email belum berhasil diverifikasi. Periksa kode OTP dan coba lagi."
        )
      );
    } finally {
      setVerifikasiEmail(false);
    }
  };

  const pilihFoto = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    setMenuFoto(false);

    if (!FORMAT_FOTO.includes(file.type)) {
      toast("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > MAKS_FOTO_MB * 1024 * 1024) {
      toast("Ukuran foto maksimal " + MAKS_FOTO_MB + " MB.");
      return;
    }

    setFotoSumber(URL.createObjectURL(file));
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaCrop(null);
    setBukaEditor(true);
  };

  const ambilFotoKamera = () => {
    setErrorKamera("");
    setBukaKamera(true);
  };

  const jepretKamera = () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth) {
      setErrorKamera("Kamera belum siap. Coba beberapa saat lagi.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorKamera("Gagal mengambil foto dari kamera.");
          return;
        }

        const file = new File([blob], "foto-kamera.jpg", {
          type: "image/jpeg",
        });

        setBukaKamera(false);
        setFotoSumber(URL.createObjectURL(file));
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setAreaCrop(null);
        setBukaEditor(true);
      },
      "image/jpeg",
      0.92
    );
  };

  const simpanFoto = async () => {
    if (!fotoSumber || !areaCrop) {
      toast("Atur posisi foto terlebih dahulu.");
      return;
    }

    setKirimFoto(true);
    setUmum("");

    try {
      const file = await buatHasilCrop(fotoSumber, areaCrop);
      const hasil = await auth.fotoProfil(file);

      setU(hasil);
      perbaruiSesi(hasil);
      setBukaEditor(false);
      setFotoSumber("");

      toast("Foto profil berhasil diperbarui.");
    } catch (err) {
      setUmum(err.message || "Gagal menyimpan foto profil.");
    } finally {
      setKirimFoto(false);
    }
  };

  const hapusFoto = async () => {
    if (!u?.foto_profil) return;

    setKirimFoto(true);

    try {
      const hasil = await auth.hapusFotoProfil();

      setU(hasil);
      perbaruiSesi(hasil);
      setMenuFoto(false);
      setLihatFoto(false);
      setKonfirmasiHapusFoto(false);

      toast("Foto profil berhasil dihapus.");
    } catch (err) {
      setUmum(err.message || "Gagal menghapus foto profil.");
    } finally {
      setKirimFoto(false);
    }
  };

 

  const simpanSandi = async (e) => {
    e.preventDefault();
    setUmum("");

    // Tahap 1: meminta OTP menggunakan kata sandi lama.
    if (!passwordOtp) {
      if (passwordJeda > 0) {
        setUmum(
          `Tunggu ${formatWaktu(passwordJeda)} lagi sebelum meminta OTP baru.`
        );
        return;
      }

      if (!f.lama.trim()) {
        setG({ lama: "Kata sandi lama wajib diisi." });
        return;
      }

      setG({});
      setKirimSandi(true);

      try {
        const hasil = await auth.otpPasswordMinta(f.lama);

        setPasswordOtp(true);
        setPasswordTerverifikasi(false);
        setPasswordKode("");
        setPasswordBerlaku(Number(hasil?.berlaku_detik) || 300);
        setPasswordJeda(Number(hasil?.jeda_kirim_detik) || 60);

        toast("OTP dikirim ke email akun Anda. Periksa kotak masuk email.");
      } catch (err) {
        setUmum(
          pesanRamahAkun(
            err,
            "Kode OTP belum dapat dikirim. Periksa kata sandi lama dan coba lagi."
          )
        );
      } finally {
        setKirimSandi(false);
      }

      return;
    }

    // Tahap 2: verifikasi OTP.
    if (!passwordTerverifikasi) {
      if (passwordBerlaku <= 0) {
        setUmum(
          "Kode OTP sudah kedaluwarsa. Silakan kirim ulang OTP untuk mendapatkan kode baru."
        );
        return;
      }

      if (!/^\d{6}$/.test(passwordKode)) {
        setG({ kode: "Kode OTP harus terdiri dari 6 angka." });
        return;
      }

      setG({});
      setKirimSandi(true);

      try {
        await auth.otpPasswordCek(passwordKode);

        setPasswordTerverifikasi(true);
        toast("OTP berhasil diverifikasi. Silakan buat kata sandi baru.");
      } catch (err) {
        setUmum(
          pesanRamahAkun(
            err,
            "Kode OTP belum berhasil diverifikasi. Periksa kembali kode yang dimasukkan."
          )
        );
      } finally {
        setKirimSandi(false);
      }

      return;
    }

    // Tahap 3: menyimpan kata sandi baru.
    if (passwordBerlaku <= 0) {
      setPasswordTerverifikasi(false);
      setUmum(
        "Kode OTP sudah kedaluwarsa. Silakan kirim ulang OTP untuk melanjutkan."
      );
      return;
    }

    const x = {};

    if (!f.baru.trim()) {
      x.baru = "Kata sandi baru wajib diisi.";
    } else if (f.baru.length < 8) {
      x.baru = "Kata sandi baru minimal 8 karakter.";
    } else if (f.baru.length > 72) {
      x.baru = "Kata sandi baru maksimal 72 karakter.";
    } else if (f.baru === f.lama) {
      x.baru = "Masukkan kata sandi baru yang berbeda dari kata sandi lama.";
    }

    if (!f.ulang) {
      x.ulang = "Konfirmasi kata sandi baru wajib diisi.";
    } else if (f.ulang !== f.baru) {
      x.ulang = "Konfirmasi kata sandi tidak sama.";
    }

    setG(x);

    if (Object.keys(x).length) return;

    setKirimSandi(true);

    try {
      await auth.otpPasswordVerifikasi(f.baru, passwordKode);

      setF({ lama: "", baru: "", ulang: "" });
      setPasswordKode("");
      setPasswordOtp(false);
      setPasswordTerverifikasi(false);
      setPasswordBerlaku(0);
      // passwordJeda sengaja tidak direset.

      setG({});
      toast("Kata sandi berhasil diubah.");
      setHalamanAkun("utama");
    } catch (err) {
      setUmum(
        pesanRamahAkun(
          err,
          "Kata sandi belum berhasil diubah. Periksa kembali kode OTP dan coba lagi."
        )
      );
    } finally {
      setKirimSandi(false);
    }
  };

  const kirimUlangPasswordOtp = async () => {
    if (passwordJeda > 0 || kirimSandi) return;

    if (!f.lama) {
      setUmum(
        "Kata sandi lama tidak ditemukan. Silakan ulangi proses ubah kata sandi."
      );
      return;
    }

    setKirimSandi(true);
    setUmum("");

    try {
      const hasil = await auth.otpPasswordMinta(f.lama);

      setPasswordKode("");
      setPasswordTerverifikasi(false);
      setPasswordBerlaku(Number(hasil?.berlaku_detik) || 300);
      setPasswordJeda(Number(hasil?.jeda_kirim_detik) || 60);

      toast("OTP baru berhasil dikirim ke email akun Anda.");
    } catch (err) {
      setUmum(
        pesanRamahAkun(
          err,
          "OTP belum dapat dikirim ulang. Silakan coba lagi."
        )
      );
    } finally {
      setKirimSandi(false);
    }
  };


  const urlFoto = u?.foto_profil
    ? `${API_URL}/uploads/${u.foto_profil}`
    : "";

  return (
    <Portal aktif="/akun" krumb="Akun saya">
      <Judul
        judul="Akun saya"
        sub="Kelola informasi profil dan keamanan akun."
      />

      <Alert>{galat}</Alert>
      <Alert>{umum}</Alert>

      {!u && !galat && <Memuat />}

      {u && (
        <>
          <section className="kartu">
            <div
              className="aksi"
              style={{ alignItems: "center", flexWrap: "wrap" }}
            >
              <div
                style={{
                  position: "relative",
                  width: 76,
                  height: 76,
                  flexShrink: 0,
                }}
              >
                {urlFoto ? (
                  <img
                    src={urlFoto}
                    alt="Foto profil"
                    className="avatar"
                    style={{
                      width: 76,
                      height: 76,
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  <span
                    className="avatar"
                    style={{ width: 76, height: 76, fontSize: "1.4rem" }}
                  >
                    {inisial(u.nama)}
                  </span>
                )}

                <button
                  type="button"
                  aria-label="Menu foto profil"
                  onClick={() => setMenuFoto((v) => !v)}
                  disabled={kirimFoto}
                  style={{
                    position: "absolute",
                    right: -4,
                    bottom: -4,
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    border: "2px solid white",
                    background: "var(--primer, #2f855a)",
                    color: "white",
                    cursor: "pointer",
                    padding: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 15,
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </button>

                {menuFoto && (
                  <div
                    onClick={() => setMenuFoto(false)}
                    style={{
                      position: "fixed",
                      inset: 0,
                      zIndex: 10000,
                      background: "rgba(0,0,0,.42)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 16,
                    }}
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        width: "min(100%, 340px)",
                        padding: 18,
                        borderRadius: 22,
                        background: "white",
                        boxShadow: "0 18px 55px rgba(0,0,0,.22)",
                        color: "#183d2d",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 17,
                          fontWeight: 700,
                          marginBottom: 14,
                        }}
                      >
                        Foto profil
                      </div>

                      <label
                        htmlFor="foto-profil-akun"
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                          padding: "13px 10px",
                          borderRadius: 12,
                          cursor: "pointer",
                          fontSize: 15,
                          fontWeight: 500,
                        }}
                      >
                        <svg
                          width="23"
                          height="23"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
                          <circle cx="12" cy="13" r="4" />
                        </svg>
                        <span>Pilih foto dari perangkat</span>
                      </label>

                      <input
                        id="foto-profil-akun"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={pilihFoto}
                        disabled={kirimFoto}
                        style={{ display: "none" }}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setMenuFoto(false);
                          ambilFotoKamera();
                        }}
                        disabled={kirimFoto}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                          width: "100%",
                          padding: "13px 10px",
                          border: 0,
                          background: "transparent",
                          borderRadius: 12,
                          cursor: "pointer",
                          color: "inherit",
                          fontSize: 15,
                          fontWeight: 500,
                          textAlign: "left",
                        }}
                      >
                        <svg
                          width="23"
                          height="23"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 7h3l2-3h6l2 3h3v13H4z" />
                          <circle cx="12" cy="13" r="4" />
                        </svg>
                        <span>Ambil foto dengan kamera</span>
                      </button>

                      {urlFoto && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuFoto(false);
                              setLihatFoto(true);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 14,
                              width: "100%",
                              padding: "13px 10px",
                              border: 0,
                              background: "transparent",
                              borderRadius: 12,
                              cursor: "pointer",
                              color: "inherit",
                              fontSize: 15,
                              fontWeight: 500,
                              textAlign: "left",
                            }}
                          >
                            <svg
                              width="23"
                              height="23"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                            <span>Lihat foto</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setMenuFoto(false);
                              setKonfirmasiHapusFoto(true);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 14,
                              width: "100%",
                              padding: "13px 10px",
                              border: 0,
                              background: "transparent",
                              borderRadius: 12,
                              cursor: "pointer",
                              color: "#dc2626",
                              fontSize: 15,
                              fontWeight: 600,
                              textAlign: "left",
                            }}
                          >
                            <svg
                              width="23"
                              height="23"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" />
                            </svg>
                            <span>Hapus foto</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => setMenuFoto(false)}
                        style={{
                          width: "100%",
                          marginTop: 10,
                          padding: 12,
                          border: "1px solid #e5e7eb",
                          color: "#183d2d",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <h3 style={{ margin: 0 }}>{u.nama}</h3>
                <p
                  className="kecil"
                  style={{ margin: 0, overflowWrap: "anywhere" }}
                >
                  {u.email}
                </p>
                <p className="kecil" style={{ margin: "4px 0 0" }}>
                  {admin ? "Administrator" : "Petani"}
                </p>
              </div>
            </div>

            <p className="kecil" style={{ marginBottom: 0 }}>
              JPG, PNG, atau WEBP. Maksimal {MAKS_FOTO_MB} MB.
            </p>

            <div
              className="siklus"
              style={{
                marginTop: "1rem",
                paddingBottom: 0,
                borderBottom: 0,
              }}
            >
              <div className="tanggal" style={{ marginTop: 0 }}>
                <div>
                  <small>Peran</small>
                  <b>{admin ? "Admin" : "Petani"}</b>
                </div>

                {!admin && (
                  <div>
                    <small>Paket</small>
                    <b>
                      {premium?.premium_aktif
                        ? `Premium s.d. ${tanggalPendek(premium.premium_sampai)}`
                        : "Dasar (gratis)"}
                    </b>
                  </div>
                )}
              </div>
            </div>
          </section>

          {halamanAkun === "utama" ? (
            <section className="kartu" style={{ marginTop: "1rem" }}>
              <h2>Pengaturan Akun</h2>
              <p className="kecil">
                Pilih informasi akun yang ingin diubah.
              </p>

              <button
                type="button"
                className="btn sekunder primerpenuh"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  textAlign: "left",
                }}
                onClick={() => {
                  setProfil({ nama: u.nama || "", email: u.email || "" });
                  setErrorProfil({});
                  setUmum("");
                  setHalamanAkun("nama");
                }}
              >
                <span style={{ fontWeight: 700 }}>Ubah Nama</span>
                <small style={{ fontWeight: 400, textAlign: "right" }}>
                  {u.nama || "Belum ada nama"}
                </small>
              </button>

              <button
                type="button"
                className="btn sekunder primerpenuh"
                style={{
                  marginTop: "0.75rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  textAlign: "left",
                }}
                  onClick={() => {
                    setProfil({ nama: u.nama || "", email: "" });
                    setErrorProfil({});
                    setUmum("");
                    setEmailOtp(false);
                    setEmailKode("");
                    setEmailBerlaku(0);
                    setHalamanAkun("email");
                  }}
              >
                <span style={{ fontWeight: 700 }}>Ubah Email</span>
                <small style={{ fontWeight: 400, textAlign: "right" }}>
                  {u.email || "Belum ada email"}
                </small>
              </button>

              <button
                type="button"
                className="btn sekunder primerpenuh"
                style={{ marginTop: "0.75rem" }}
                onClick={() => {
                  setF({ lama: "", baru: "", ulang: "" });
                  setG({});
                  setUmum("");
                  setPasswordOtp(false);
                  setPasswordTerverifikasi(false);
                  setPasswordKode("");
                  setPasswordBerlaku(0);
                  setHalamanAkun("password");
                }}
              >
                Ubah Kata Sandi
              </button>
            </section>
          ) : halamanAkun === "nama" ? (
            <form
              className="kartu"
              onSubmit={simpanProfil}
              noValidate
              style={{ marginTop: "1rem" }}
            >
              <button
                type="button"
                className="btn sekunder"
                style={{
                  padding: "6px 12px",
                  fontSize: 14,
                  width: "fit-content",
                  marginBottom: 12,
                }}
                onClick={() => setHalamanAkun("utama")}
              >
                &#8592; Kembali
              </button>

              <h2>Ubah Nama</h2>

              <Field label="Nama baru" error={errorProfil.nama}>
                <input
                  type="text"
                  value={profil.nama}
                  onChange={ubahProfilInput("nama")}
                  placeholder="Masukkan nama baru"
                  autoComplete="name"
                  required
                />
              </Field>

              <button
                type="submit"
                className="btn primerpenuh"
                disabled={kirimProfil}
              >
                {kirimProfil ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </form>
          ) : halamanAkun === "email" ? (
            <form
              className="kartu"
              onSubmit={simpanProfil}
              noValidate
              style={{ marginTop: "1rem" }}
            >
              <button
                type="button"
                className="btn sekunder"
                style={{
                  padding: "6px 12px",
                  fontSize: 14,
                  width: "fit-content",
                  marginBottom: 12,
                }}
                  onClick={() => {
                    setHalamanAkun("utama");
                    setEmailOtp(false);
                    setEmailKode("");
                    setEmailBerlaku(0);
                    setUmum("");
                  }}
              >
                &#8592; Kembali
              </button>

              <h2>Ubah Email</h2>

              <p className="kecil">
                Email saat ini: <strong>{u.email}</strong>
              </p>

              <p className="kecil">
                Masukkan email baru. Kami akan mengirim kode OTP untuk verifikasi.
              </p>

              <Field label="Email baru" error={errorProfil.email}>
                <input
                  type="email"
                  value={profil.email}
                  onChange={ubahProfilInput("email")}
                  placeholder="Masukkan email baru"
                  autoComplete="email"
                  required
                  disabled={emailOtp}
                />
              </Field>

              {!emailOtp ? (
              <button
                type="submit"
                className="btn primerpenuh"
                disabled={kirimProfil || emailJeda > 0}
              >
                {kirimProfil
                  ? "Mengirim OTP..."
                  : emailJeda > 0
                    ? `Kirim Kode OTP dalam ${formatWaktu(emailJeda)}`
                    : "Kirim Kode OTP"}
              </button>
              ) : (
                <>
                  <p className="kecil">
                    Kode OTP sudah dikirim ke email baru. Periksa kotak masuk
                    atau folder spam.
                  </p>

                  <p className="kecil">
                    {emailBerlaku > 0
                      ? `Sisa masa berlaku OTP: ${formatWaktu(emailBerlaku)}`
                      : "Kode OTP sudah kedaluwarsa. Silakan kirim ulang."}
                  </p>

                  <Field label="Kode OTP">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={emailKode}
                      onChange={(e) =>
                        setEmailKode(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      placeholder="Masukkan 6 angka OTP"
                      autoComplete="one-time-code"
                    />
                  </Field>

                  <button
                    type="button"
                    className="btn sekunder"
                    disabled={emailJeda > 0 || kirimProfil || verifikasiEmail}
                    onClick={kirimUlangEmailOtp}
                  >
                    {kirimProfil
                      ? "Mengirim OTP..."
                      : emailJeda > 0
                        ? `Kirim ulang dalam ${emailJeda} detik`
                        : "Kirim ulang OTP"}
                  </button>

                  <button
                    type="button"
                    className="btn primerpenuh"
                    onClick={verifikasiEmailBaru}
                    disabled={verifikasiEmail}
                  >
                    {verifikasiEmail
                      ? "Memverifikasi..."
                      : "Verifikasi OTP dan Simpan Email"}
                  </button>

                  <button
                    type="button"
                    className="btn sekunder"
                    onClick={() => {
                      setEmailOtp(false);
                      setEmailKode("");
                      setEmailBerlaku(0);
                      setUmum("");
                    }}
                  >
                    Batal
                  </button>
                </>
              )}
            </form>
          ) : halamanAkun === "password" ? (
            <form
              className="kartu"
              onSubmit={simpanSandi}
              noValidate
              style={{ marginTop: "1rem" }}
            >
              <button
                type="button"
                className="btn sekunder"
                style={{
                  padding: "6px 12px",
                  fontSize: 14,
                  width: "fit-content",
                  marginBottom: 12,
                }}
                onClick={() => setHalamanAkun("utama")}
              >
                &#8592; Kembali
              </button>

              <h2>Ubah Kata Sandi</h2>

    
          {!passwordOtp ? (
            <>
              <Field label="Kata sandi lama" error={g.lama}>
                <InputSandi
                  value={f.lama}
                  onChange={ubahSandiInput("lama")}
                  placeholder="Kata sandi saat ini"
                  autoComplete="current-password"
                />
              </Field>

              <button
                type="submit"
                className="btn primerpenuh"
                disabled={kirimSandi || passwordJeda > 0}
              >
                {kirimSandi
                  ? "Mengirim OTP..."
                  : passwordJeda > 0
                    ? `Kirim OTP dalam ${formatWaktu(passwordJeda)}`
                    : "Kirim OTP ke Email"}
              </button>
            </>
          ) : !passwordTerverifikasi ? (
            <>
              <p className="kecil">
                OTP sudah dikirim ke email akun Anda. Masukkan 6 angka kode OTP untuk melanjutkan.
              </p>

              <p className="kecil">
                {passwordBerlaku > 0
                  ? `Sisa masa berlaku OTP: ${formatWaktu(passwordBerlaku)}`
                  : "Kode OTP sudah kedaluwarsa. Silakan kirim ulang."}
              </p>

              <Field label="Kode OTP" error={g.kode}>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={passwordKode}
                  onChange={(e) =>
                    setPasswordKode(
                      e.target.value.replace(/\D/g, "").slice(0, 6)
                    )
                  }
                  placeholder="Masukkan 6 angka OTP"
                  autoComplete="one-time-code"
                />
              </Field>

              <button
                type="button"
                className="btn sekunder"
                disabled={passwordJeda > 0 || kirimSandi}
                onClick={kirimUlangPasswordOtp}
              >
                {kirimSandi
                  ? "Mengirim OTP..."
                  : passwordJeda > 0
                    ? `Kirim ulang dalam ${formatWaktu(passwordJeda)}`
                    : "Kirim ulang OTP"}
              </button>

              <button
                type="submit"
                className="btn primerpenuh"
                disabled={kirimSandi}
              >
                {kirimSandi ? "Memverifikasi..." : "Verifikasi OTP"}
              </button>

              <button
                type="button"
                className="btn sekunder"
                onClick={() => {
                  setPasswordOtp(false);
                  setPasswordTerverifikasi(false);
                  setPasswordKode("");
                  setPasswordBerlaku(0);
                  setF({ lama: "", baru: "", ulang: "" });
                  setG({});
                  setUmum("");
                }}
              >
                Batal
              </button>
            </>
          ) : (
            <>
              <p className="kecil">
                <strong>OTP berhasil diverifikasi.</strong> Sekarang masukkan kata sandi baru.
              </p>

              <Field
                label="Kata sandi baru"
                error={g.baru}
                hint="Minimal 8 karakter."
              >
                <InputSandi
                  value={f.baru}
                  onChange={ubahSandiInput("baru")}
                  placeholder="Kata sandi baru"
                  autoComplete="new-password"
                />
              </Field>

              <Field
                label="Konfirmasi kata sandi baru"
                error={g.ulang}
              >
                <InputSandi
                  value={f.ulang}
                  onChange={ubahSandiInput("ulang")}
                  placeholder="Ulangi kata sandi baru"
                  autoComplete="new-password"
                />
              </Field>

              <button
                type="submit"
                className="btn primerpenuh"
                disabled={kirimSandi}
              >
                {kirimSandi ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
              </button>

              <button
                type="button"
                className="btn sekunder"
                onClick={() => {
                  setPasswordOtp(false);
                  setPasswordTerverifikasi(false);
                  setPasswordKode("");
                  setPasswordBerlaku(0);
                  setF({ lama: "", baru: "", ulang: "" });
                  setG({});
                  setUmum("");
                }}
              >
                Batal
              </button>
            </>
                  )}
            </form>
          ) : null}

      {lihatFoto && urlFoto && (
        <div
          onClick={() => setLihatFoto(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10002,
            background: "rgba(0,0,0,.9)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
          }}
        >
          <button
            type="button"
            className="btn sekunder"
            onClick={() => setLihatFoto(false)}
            style={{ position: "absolute", top: 20, right: 20 }}
          >
            <svg
              width="23"
              height="23"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>

          <img
            src={urlFoto}
            alt="Foto profil ukuran besar"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "min(90vw, 600px)",
              maxHeight: "80vh",
              objectFit: "contain",
              borderRadius: 12,
            }}
          />
        </div>
      )}

      {bukaEditor && fotoSumber && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(0,0,0,.75)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
          }}
        >
          <section
            className="kartu"
            style={{
              width: "min(100%, 480px)",
              maxHeight: "95vh",
              overflowY: "auto",
            }}
          >
            <h2 style={{ marginTop: 0 }}>Atur Foto Profil</h2>

            <p className="kecil">
              Geser foto untuk mengatur posisi. Gunakan zoom untuk
              memperbesar atau memperkecil.
            </p>

            <div
              style={{
                position: "relative",
                width: "100%",
                height: 300,
                background: "#222",
                overflow: "hidden",
                borderRadius: 12,
              }}
            >
              <Cropper
                image={fotoSumber}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setAreaCrop(pixels)}
              />
            </div>

            <label style={{ display: "block", marginTop: "1rem" }}>
              <span className="kecil">Perbesar / perkecil foto</span>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                style={{ width: "100%" }}
              />
            </label>

            <div className="aksi" style={{ marginTop: "1rem" }}>
              <button
                type="button"
                className="btn sekunder"
                onClick={() => {
                  setBukaEditor(false);
                  setFotoSumber("");
                }}
                disabled={kirimFoto}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn primer"
                onClick={simpanFoto}
                disabled={kirimFoto || !areaCrop}
              >
                {kirimFoto ? "Menyimpan..." : "Simpan Foto"}
              </button>
            </div>
          </section>
        </div>
      )}

      {bukaKamera && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10001,
            background: "rgba(0,0,0,.8)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
          }}
        >
          <section
            className="kartu"
            style={{ width: "min(100%, 480px)" }}
          >
            <h2 style={{ marginTop: 0 }}>
              Ambil Foto dengan Kamera
            </h2>

            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={{
                width: "100%",
                maxHeight: 360,
                background: "#222",
                borderRadius: 12,
                objectFit: "cover",
              }}
            />

            <Alert>{errorKamera}</Alert>

            <div
              className="aksi"
              style={{ marginTop: "1rem", flexWrap: "wrap" }}
            >
              <button
                type="button"
                className="btn sekunder"
                onClick={() => setBukaKamera(false)}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn primer"
                onClick={jepretKamera}
                disabled={!!errorKamera}
              >
                Ambil Foto
              </button>
            </div>
          </section>
        </div>
      )}

      {konfirmasiHapusFoto && (
        <div
          onClick={() =>
            !kirimFoto && setKonfirmasiHapusFoto(false)
          }
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10003,
            background: "rgba(0,0,0,.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <section
            className="kartu"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(100%, 400px)",
              padding: "1.5rem",
              borderRadius: 18,
            }}
          >
            <h2 style={{ marginTop: 0 }}>Hapus foto profil?</h2>

            <p className="kecil" style={{ lineHeight: 1.6 }}>
              Foto profil kamu akan dihapus dan kembali menggunakan foto
              profil default. Kamu yakin ingin melanjutkan?
            </p>

            <div
              className="aksi"
              style={{ marginTop: "1.25rem", flexWrap: "wrap" }}
            >
              <button
                type="button"
                className="btn sekunder"
                onClick={() => setKonfirmasiHapusFoto(false)}
                disabled={kirimFoto}
              >
                Batal
              </button>

              <button
                type="button"
                className="btn bahaya"
                onClick={hapusFoto}
                disabled={kirimFoto}
              >
                {kirimFoto ? "Menghapus..." : "Hapus foto"}
              </button>
            </div>
          </section>
        </div>
      )}

      <button
        type="button"
        className="btn sekunder penuh"
        style={{ marginTop: "1rem" }}
        onClick={keluar}
      >
        Keluar dari Akun
      </button>
        </>
      )}
    </Portal>
  );
}