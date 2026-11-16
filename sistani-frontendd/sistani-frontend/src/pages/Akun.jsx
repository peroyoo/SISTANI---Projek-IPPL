import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { auth } from "../api/index.js";
import { useAuth } from "../context/Auth.jsx";
import { Alert, Field, InputSandi, Judul, Memuat, Portal, toast } from "../components/ui.jsx";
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
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("Gagal memproses foto."));
      resolve(new File([blob], "foto-profil.jpg", { type: "image/jpeg" }));
    }, "image/jpeg", 0.92);
  });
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
  const [kirimEmailOtp, setKirimEmailOtp] = useState(false);
  const [verifikasiEmail, setVerifikasiEmail] = useState(false);

  const [passwordOtp, setPasswordOtp] = useState(false);
  const [passwordKode, setPasswordKode] = useState("");
  const [kirimPasswordOtp, setKirimPasswordOtp] = useState(false);
  const [menuFoto, setMenuFoto] = useState(false);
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

  const admin = sesi.role === "admin";

  useEffect(() => {
    auth.saya()
      .then((data) => {
        setU(data);
        setProfil({
          nama: data.nama || "",
          email: data.email || "",
        });
      })
      .catch((e) => setGalat(e.message));
  }, []);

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
  };

  const ubahSandiInput = (k) => (e) => {
    setF((sebelumnya) => ({
      ...sebelumnya,
      [k]: e.target.value,
    }));
  };

  const simpanProfil = async (e) => {
    e.preventDefault();

    const x = {};
    if (profil.nama.trim().length < 2) {
      x.nama = "Nama minimal 2 karakter.";
    }
    if (!profil.email.trim()) {
      x.email = "Email wajib diisi.";
    }

    setErrorProfil(x);
    setUmum("");
    if (Object.keys(x).length) return;

    setKirimProfil(true);
    try {
      const emailBaru = profil.email.trim().toLowerCase();
      const emailLama = (u.email || "").trim().toLowerCase();

      if (emailBaru !== emailLama) {
        await auth.otpEmailMinta(profil.nama.trim(), emailBaru);
        setEmailOtp(true);
        setEmailKode("");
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
      }
    } catch (err) {
      setUmum(err.message);
    } finally {
      setKirimProfil(false);
    }
  };

  const verifikasiEmailBaru = async (e) => {
    e.preventDefault();

    if (!emailKode.trim()) {
      setUmum("Masukkan kode OTP dari email baru.");
      return;
    }

    setVerifikasiEmail(true);
    setUmum("");

    try {
      const hasil = await auth.otpEmailVerifikasi(
        profil.email.trim(),
        emailKode.trim()
      );

      setU(hasil);
      perbaruiSesi(hasil);
      setProfil({
        nama: hasil.nama || "",
        email: hasil.email || "",
      });
      setEmailOtp(false);
      setEmailKode("");
      toast("Email dan nama profil berhasil diperbarui.");
      setHalamanAkun("utama");
    } catch (err) {
      setUmum(err.message);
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
      toast(`Ukuran foto maksimal ${MAKS_FOTO_MB} MB.`);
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

    canvas.toBlob((blob) => {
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
    }, "image/jpeg", 0.92);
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
    if (!window.confirm("Hapus foto profil?")) return;

    setKirimFoto(true);
    try {
      const hasil = await auth.hapusFotoProfil();
      setU(hasil);
      perbaruiSesi(hasil);
      setMenuFoto(false);
      setLihatFoto(false);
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

    if (!passwordOtp) {
      if (!f.lama) {
        setG({ lama: "Kata sandi lama wajib diisi." });
        return;
      }

      setG({});
      setKirimSandi(true);

      try {
        await auth.otpPasswordMinta(f.lama);
        setPasswordOtp(true);
        setPasswordKode("");
        toast("OTP dikirim ke email akun Anda. Periksa kotak masuk email.");
      } catch (err) {
        setUmum(err.message);
      } finally {
        setKirimSandi(false);
      }

      return;
    }

    const x = {};

    if (!passwordKode.trim()) {
      x.kode = "Kode OTP wajib diisi.";
    }
    if (f.baru.length < 8) {
      x.baru = "Kata sandi baru minimal 8 karakter.";
    } else if (f.baru.length > 72) {
      x.baru = "Kata sandi baru maksimal 72 karakter.";
    }
    if (f.baru === f.lama) {
      x.baru = "Kata sandi baru tidak boleh sama dengan kata sandi lama.";
    }
    if (f.ulang !== f.baru) {
      x.ulang = "Konfirmasi kata sandi tidak sama.";
    }

    setG(x);
    if (Object.keys(x).length) return;

    setKirimSandi(true);

    try {
      await auth.otpPasswordVerifikasi(f.baru, passwordKode.trim());
      setF({ lama: "", baru: "", ulang: "" });
      setPasswordKode("");
      setPasswordOtp(false);
      toast("Kata sandi berhasil diubah.");
    } catch (err) {
      setUmum(err.message);
    } finally {
      setKirimSandi(false);
    }
  };
  const urlFoto = u?.foto_profil
    ? `${API_URL}/uploads/${u.foto_profil}`
    : "";

  return (
    <Portal aktif="/akun" krumb="Akun saya">
      <Judul judul="Akun saya" sub="Kelola informasi profil dan keamanan akun." />

      <Alert>{galat}</Alert>
      <Alert>{umum}</Alert>

      {!u && !galat && <Memuat />}

      {u && (
        <>
          <section className="kartu">
            <div className="aksi" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
                {urlFoto ? (
                  <img
                    src={urlFoto}
                    alt="Foto profil"
                    className="avatar"
                    style={{ width: 76, height: 76, objectFit: "cover" }}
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
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>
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
                      <div style={{
                        fontSize: 17,
                        fontWeight: 700,
                        marginBottom: 14,
                      }}>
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
                  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>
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
                  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/></svg>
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
                          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
                          <span>Lihat foto</span>
                          </button>

                          <button
                            type="button"
                            onClick={hapusFoto}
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
                          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg>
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
                <p className="kecil" style={{ margin: 0, overflowWrap: "anywhere" }}>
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

            <div className="siklus" style={{ marginTop: "1rem", paddingBottom: 0, borderBottom: 0 }}>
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
              <p className="kecil">Pilih informasi akun yang ingin diubah.</p>

              <button type="button" className="btn sekunder primerpenuh" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }} onClick={() => { setProfil({ nama: u.nama || "", email: u.email || "" }); setErrorProfil({}); setHalamanAkun("nama"); }}>
                <span style={{ fontWeight: 700 }}>Ubah Nama</span>

                <small style={{ fontWeight: 400, textAlign: "right" }}>{u.nama || "Belum ada nama"}</small>
              </button>

              <button type="button" className="btn sekunder primerpenuh" style={{ marginTop: "0.75rem", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }} onClick={() => { setProfil({ nama: u.nama || "", email: u.email || "" }); setErrorProfil({}); setEmailOtp(false); setEmailKode(""); setHalamanAkun("email"); }}>
                <span style={{ fontWeight: 700 }}>Ubah Email</span>

                <small style={{ fontWeight: 400, textAlign: "right" }}>{u.email || "Belum ada email"}</small>
              </button>

              <button type="button" className="btn sekunder primerpenuh" style={{ marginTop: "0.75rem" }} onClick={() => { setF({ lama: "", baru: "", ulang: "" }); setG({}); setPasswordOtp(false); setPasswordKode(""); setHalamanAkun("password"); }}>
                Ubah Kata Sandi
              </button>
            </section>
          ) : halamanAkun === "nama" ? (
            <form className="kartu" onSubmit={simpanProfil} noValidate style={{ marginTop: "1rem" }}>
              <button type="button" className="btn sekunder" style={{ padding: "6px 12px", fontSize: 14, width: "fit-content", marginBottom: 12 }} onClick={() => setHalamanAkun("utama")}>&#8592; Kembali</button>
              <h2>Ubah Nama</h2>
              <Field label="Nama baru" error={errorProfil.nama}>
                <input type="text" value={profil.nama} onChange={ubahProfilInput("nama")} placeholder="Masukkan nama baru" autoComplete="name" required />
              </Field>
              <button className="btn primerpenuh" disabled={kirimProfil}>
                {kirimProfil ? "Menyimpan..." : "Simpan Nama"}
              </button>
            </form>
          ) : halamanAkun === "email" ? (
            <form className="kartu" onSubmit={simpanProfil} noValidate style={{ marginTop: "1rem" }}>
              <button type="button" className="btn sekunder" style={{ padding: "6px 12px", fontSize: 14, width: "fit-content", marginBottom: 12 }} onClick={() => { setHalamanAkun("utama"); setEmailOtp(false); setEmailKode(""); }}>&#8592; Kembali</button>
              <h2>Ubah Email</h2>
              <p className="kecil">Masukkan email baru. Kami akan mengirim kode OTP untuk verifikasi.</p>
              <Field label="Email baru" error={errorProfil.email}>
                <input type="email" value={profil.email} onChange={ubahProfilInput("email")} placeholder="Masukkan email baru" autoComplete="email" required disabled={emailOtp} />
              </Field>

              {!emailOtp ? (
                <button className="btn primerpenuh" disabled={kirimProfil}>
                  {kirimProfil ? "Mengirim OTP..." : "Kirim Kode OTP"}
                </button>
              ) : (
                <>
                  <p className="kecil">Kode OTP sudah dikirim ke email baru. Periksa kotak masuk atau folder spam.</p>
                  <Field label="Kode OTP">
                    <input type="text" value={emailKode} onChange={(e) => setEmailKode(e.target.value)} placeholder="Masukkan kode OTP" autoComplete="one-time-code" />
                  </Field>
                  <button type="button" className="btn primerpenuh" onClick={verifikasiEmailBaru} disabled={verifikasiEmail}>
                    {verifikasiEmail ? "Memverifikasi..." : "Verifikasi OTP dan Simpan Email"}
                  </button>
                  <button type="button" className="btn sekunder" onClick={() => { setEmailOtp(false); setEmailKode(""); }}>
                    Batal
                  </button>
                </>
              )}
            </form>
          ) : halamanAkun === "password" ? (<form className="kartu" onSubmit={simpanSandi} noValidate style={{ marginTop: "1rem" }}>
              <button type="button" className="btn sekunder" style={{ padding: "6px 12px", fontSize: 14, width: "fit-content", marginBottom: 12 }} onClick={() => setHalamanAkun("utama")}>&#8592; Kembali</button>
            <h2>Ubah Kata Sandi</h2>

            <Field label="Kata sandi lama" error={g.lama}>
              <InputSandi
                value={f.lama}
                onChange={ubahSandiInput("lama")}
                placeholder="Kata sandi saat ini"
                autoComplete="current-password"
                disabled={passwordOtp}
              />
            </Field>

            {!passwordOtp ? (
              <button className="btn primerpenuh" disabled={kirimSandi}>
                {kirimSandi ? "Mengirim OTP..." : "Kirim OTP ke Email"}
              </button>
            ) : (
              <>
                <p className="kecil">OTP sudah dikirim ke email akun Anda. Masukkan kode untuk melanjutkan.</p>

                <Field label="Kode OTP">
                  <input
                    type="text"
                    value={passwordKode}
                    onChange={(e) => setPasswordKode(e.target.value)}
                    placeholder="Masukkan kode OTP"
                    autoComplete="one-time-code"
                  />
                </Field>

                <Field label="Kata sandi baru" error={g.baru} hint="Minimal 8 karakter.">
                  <InputSandi
                    value={f.baru}
                    onChange={ubahSandiInput("baru")}
                    placeholder="Kata sandi baru"
                    autoComplete="new-password"
                  />
                </Field>

                <Field label="Konfirmasi kata sandi baru" error={g.ulang}>
                  <InputSandi
                    value={f.ulang}
                    onChange={ubahSandiInput("ulang")}
                    placeholder="Ulangi kata sandi baru"
                    autoComplete="new-password"
                  />
                </Field>

                <button className="btn primerpenuh" disabled={kirimSandi}>
                  {kirimSandi ? "Memverifikasi..." : "Verifikasi OTP dan Ubah Kata Sandi"}
                </button>

                <button type="button" className="btn sekunder" onClick={() => { setPasswordOtp(false); setPasswordKode(""); setF({ lama: "", baru: "", ulang: "" }); }}>
                  Batal
                </button>
              </>
            )}
          </form>
          ) : null}
        </>
      )}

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
                  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m18 6-12 12M6 6l12 12"/></svg>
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
            style={{ width: "min(100%, 480px)", maxHeight: "95vh", overflowY: "auto" }}
          >
            <h2 style={{ marginTop: 0 }}>Atur Foto Profil</h2>
            <p className="kecil">Geser foto untuk mengatur posisi. Gunakan zoom untuk memperbesar atau memperkecil.</p>

            <div style={{ position: "relative", width: "100%", height: 300, background: "#222", overflow: "hidden", borderRadius: 12 }}>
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
          <section className="kartu" style={{ width: "min(100%, 480px)" }}>
            <h2 style={{ marginTop: 0 }}>Ambil Foto dengan Kamera</h2>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              style={{ width: "100%", maxHeight: 360, background: "#222", borderRadius: 12, objectFit: "cover" }}
            />
            <Alert>{errorKamera}</Alert>
            <div className="aksi" style={{ marginTop: "1rem", flexWrap: "wrap" }}>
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

      <button
        className="btn sekunder penuh"
        style={{ marginTop: "1rem" }}
        onClick={keluar}
      >
        Keluar dari Akun
      </button>
    </Portal>
  );
}









