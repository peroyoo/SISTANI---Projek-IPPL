import { persen, waktuLengkap } from "../lib/format.js";
import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import { kerusakan, referensi } from "../api/index.js";
import { useAuth } from "../context/Auth.jsx";
import { Alert, Field, Ikon, Judul, Portal } from "../components/ui.jsx";
import { Hasil } from "../components/Diagnosis.jsx";
import { FORMAT_FOTO, MAKS_FOTO_MB } from "../lib/config.js";

const ukuran = (b) =>
  b >= 1048576
    ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB`
    : `${Math.ceil(b / 1024)} KB`;

const buatFotoPotongan = (sumber, area, namaFile) =>
  new Promise((resolve, reject) => {
    if (!area) {
      reject(new Error("Area foto belum siap. Silakan atur ulang foto."));
      return;
    }

    const gambar = new Image();

    gambar.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;

      const konteks = canvas.getContext("2d");

      if (!konteks) {
        reject(new Error("Browser tidak dapat memproses foto."));
        return;
      }

      konteks.drawImage(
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

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal memotong foto."));
            return;
          }

          const nama =
            (namaFile || "foto-tanaman").replace(/\.[^.]+$/, "") +
            "-crop.jpg";

          resolve(new File([blob], nama, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.92
      );
    };

    gambar.onerror = () => reject(new Error("Foto gagal dibaca."));
    gambar.src = sumber;
  });

export default function Deteksi() {
  const { premium, muatPremium } = useAuth();

  const [daftarTanaman, setDaftarTanaman] = useState([]);
  const [jenisTanaman, setJenisTanaman] = useState("");

  // Foto yang sudah disimpan dan siap dianalisis
  const [file, setFile] = useState(null);
  const [pratinjau, setPratinjau] = useState("");

  // Foto sementara yang sedang diedit di modal
  const [fotoSumber, setFotoSumber] = useState("");
  const [namaFotoSumber, setNamaFotoSumber] = useState("");
  const [bukaEditor, setBukaEditor] = useState(false);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaPotong, setAreaPotong] = useState(null);

  const [galatFile, setGalatFile] = useState("");
  const [infoFoto, setInfoFoto] = useState("");
  const [proses, setProses] = useState(false);
  const [prosesSimpan, setProsesSimpan] = useState(false);
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState(null);

  const [riwayatFoto, setRiwayatFoto] = useState([]);

  const inp = useRef(null);

  const muatRiwayatFoto = () =>
    kerusakan
      .riwayat()
      .then((daftar) =>
        setRiwayatFoto(daftar.filter((r) => r.metode === "foto"))
      )
      .catch(() => {});

  useEffect(() => {

    referensi()
      .then((d) => setDaftarTanaman(d.jenis_tanaman_diagnosis || []))
      .catch(() =>
        setGalat("Daftar tanaman gagal dimuat. Silakan muat ulang halaman.")
      );

    muatPremium();
    muatRiwayatFoto();
  }, [muatPremium]);

  // Membersihkan URL foto sementara ketika tidak digunakan lagi
  useEffect(() => {
    return () => {
      if (fotoSumber) URL.revokeObjectURL(fotoSumber);
    };
  }, [fotoSumber]);

  // Membersihkan URL pratinjau foto yang tersimpan
  useEffect(() => {
    return () => {
      if (pratinjau) URL.revokeObjectURL(pratinjau);
    };
  }, [pratinjau]);

  const pilih = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";

    if (!f) return;

    setGalatFile("");
    setInfoFoto("");

    if (!FORMAT_FOTO.includes(f.type)) {
      setGalatFile("Format foto harus JPG, PNG, atau WEBP.");
      return;
    }

    if (f.size > MAKS_FOTO_MB * 1048576) {
      setGalatFile(`Ukuran foto maksimal ${MAKS_FOTO_MB} MB.`);
      return;
    }

    // Foto baru hanya menjadi sumber sementara.
    // Foto lama tidak diganti sebelum tombol Simpan Foto ditekan.
    setFotoSumber(URL.createObjectURL(f));
    setNamaFotoSumber(f.name);

    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPotong(null);
    setGalat("");
    setBukaEditor(true);
  };

  const batalEditor = () => {
    setBukaEditor(false);
    setFotoSumber("");
    setNamaFotoSumber("");
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPotong(null);
    setGalatFile("");
  };

  const simpanFoto = async () => {
    if (!fotoSumber || !areaPotong) {
      setGalatFile("Silakan atur posisi foto terlebih dahulu.");
      return;
    }

    setProsesSimpan(true);
    setGalatFile("");
    setGalat("");

    try {
      const fotoPotong = await buatFotoPotongan(
        fotoSumber,
        areaPotong,
        namaFotoSumber
      );

      // Hasil crop disimpan di browser, belum dikirim ke AI.
      setFile(fotoPotong);
      setPratinjau(URL.createObjectURL(fotoPotong));

      setHasil(null);
      setInfoFoto("Foto berhasil disimpan dan siap dianalisis.");

      setBukaEditor(false);
      setFotoSumber("");
      setNamaFotoSumber("");
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setAreaPotong(null);
    } catch (e) {
      setGalatFile(e.message || "Gagal menyimpan foto.");
    } finally {
      setProsesSimpan(false);
    }
  };

  const resetPotongan = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPotong(null);
  };

  const analisis = async () => {
    if (!jenisTanaman) {
      setGalat("Pilih jenis tanaman terlebih dahulu.");
      return;
    }

    if (!file) {
      setGalat("Silakan pilih dan simpan foto terlebih dahulu.");
      return;
    }

    setProses(true);
    setGalat("");

    try {
      // Mengirim foto hasil crop yang sudah disimpan.
      const d = await kerusakan.foto(
        file,
        jenisTanaman,
      );

      setHasil(d);
      muatRiwayatFoto();
        } catch (e) {
      if (e.status === 503) {
        setGalat(
          "Layanan analisis foto sedang belum tersedia. Silakan coba lagi beberapa saat nanti."
        );
      } else if (e.status === 422) {
        setGalat(
          e.message ||
            "Foto belum dapat dianalisis dengan baik. Pastikan foto menampilkan daun tanaman yang dipilih dengan jelas, tidak buram, dan memiliki pencahayaan cukup. Silakan gunakan foto lain."
        );
      } else if (e.status === 403) {
        setGalat(
          "Fitur analisis foto hanya tersedia untuk pengguna Premium. Silakan periksa status Premium Anda."
        );
        muatPremium();
      } else {
        setGalat(
          "Maaf, foto belum berhasil dianalisis. Pastikan foto daun jelas dan sesuai dengan jenis tanaman yang dipilih, lalu coba kembali."
        );
      }
    } finally {
      setProses(false);
    }
  };

  const ulang = () => {
    setFile(null);
    setPratinjau("");
    setFotoSumber("");
    setNamaFotoSumber("");
    setBukaEditor(false);

    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAreaPotong(null);

    setHasil(null);
    setGalat("");
    setGalatFile("");
    setInfoFoto("");

    if (inp.current) inp.current.value = "";
  };

  const aktif = !!premium?.premium_aktif;

  const tanamanDipilih = daftarTanaman.find(
    (x) => x.kode === jenisTanaman
  );

  return (
    <Portal aktif="/deteksi" krumb="Deteksi Penyakit">
      <Judul
        eyebrow="Asisten tanaman"
        judul="Deteksi penyakit dengan AI"
        sub="Unggah foto daun tanaman untuk mengenali indikasi penyakit dan mendapatkan saran penanganan awal."
      />
      <section
  className="kartu"
  style={{
    marginTop: "1rem",
    borderLeft: "4px solid var(--hijau, #236b4a)",
  }}
>
  <h3 style={{ marginTop: 0 }}>
    <Ikon n="info" /> Informasi Deteksi AI
  </h3>

  <p>
    SISTANI menggunakan kecerdasan buatan untuk menganalisis kondisi
    daun tanaman dan membantu mengenali indikasi penyakit.
  </p>

  <b>Agar hasil deteksi lebih akurat:</b>
  <ul style={{ paddingLeft: "1.2rem", marginBottom: ".5rem" }}>
    <li>Foto harus menampilkan daun tanaman dengan jelas.</li>
    <li>Pastikan daun menjadi fokus utama foto.</li>
    <li>Hindari foto batang, akar, buah, atau bagian tanaman lainnya.</li>
    <li>Gunakan pencahayaan cukup dan hindari foto buram.</li>
  </ul>

  <p className="kecil" style={{ marginBottom: 0 }}>
    Hasil deteksi merupakan informasi awal dan sebaiknya tetap
    diperiksa lebih lanjut.
  </p>
</section>

      {premium && !aktif && (
        <div className="kartu kartu-sorot">
          <h2>Fitur khusus Premium</h2>
          <p>
            Deteksi dari foto memakai model analisis gambar. Anda tetap bisa
            memakai laporan teks secara gratis.
          </p>

          <div className="aksi">
            <a className="btn primer" href="#/premium">
              Upgrade ke Premium <Ikon n="miring" />
            </a>

            <a className="btn sekunder" href="#/kerusakan">
              Laporan teks (gratis)
            </a>
          </div>
        </div>
      )}

      {(aktif || !premium) && (
        <>
          <section className="kartu">
            <h3>
              Jenis tanaman <span className="wajib">*</span>
            </h3>

            <p className="kecil">
              Pilih jenis tanaman yang akan diperiksa. Diagnosis hanya akan
              membandingkan penyakit yang tersedia untuk tanaman tersebut.
            </p>

            <div
              style={{
                background: "var(--permukaan-2, #f1f2f1)",
                borderRadius: "10px",
                padding: ".85rem 1rem",
                margin: ".75rem 0",
              }}
            >
              <b><Ikon n="info" /> Tanaman yang didukung</b>
              <p className="kecil" style={{ margin: ".4rem 0 0" }}>
                Deteksi foto saat ini hanya tersedia untuk 12 tanaman:
                Pare, Labu Botol, Buncis, Cabai, Mentimun, Terong,
                Jagung, Kubis, Kentang, Padi, Oyong, dan Tomat.
                Silakan pilih salah satu tanaman tersebut untuk melanjutkan deteksi.
              </p>
            </div>

            <Field
              label="Tanaman yang diperiksa"
              hint="Wajib dipilih sebelum analisis foto."
            >
              <select
                value={jenisTanaman}
                onChange={(e) => {
                  setJenisTanaman(e.target.value);
                  setHasil(null);
                  setGalat("");
                }}
                disabled={!aktif || daftarTanaman.length === 0 || proses}
              >
                <option value="">-- Pilih jenis tanaman --</option>

                {daftarTanaman
                  .filter((x) =>
                    [
                      "pare",
                      "labu_air",
                      "buncis",
                      "cabai",
                      "timun",
                      "terong",
                      "jagung",
                      "kubis",
                      "kentang",
                      "padi",
                      "oyong",
                      "tomat",
                    ].includes(x.kode)
                  )
                  .map((x) => (
                    <option key={x.kode} value={x.kode}>
                      {x.nama}
                    </option>
                  ))}
              </select>
            </Field>

            {tanamanDipilih && (
              <p className="kecil">
                Tanaman dipilih: <b>{tanamanDipilih.nama}</b>
              </p>
            )}

            <div style={{ marginTop: "1rem" }}>
              <h3>
                Foto Daun Tanaman <span className="wajib">*</span>
              </h3>

              <p className="kecil">
                JPG, PNG, atau WEBP · Maks. {MAKS_FOTO_MB} MB · 1 foto.
                Pilih foto daun tanaman yang mengalami gejala.
              </p>

              <Alert>{galatFile}</Alert>

              <div className="unggah">
                <input
                  ref={inp}
                  id="berkas"
                  type="file"
                  accept={FORMAT_FOTO.join(",")}
                  onChange={pilih}
                  disabled={!aktif || proses || prosesSimpan}
                />

                {pratinjau ? (
                  <>
                    <div
                      style={{
                        width: "min(100%, 360px)",
                        margin: "0 auto",
                        textAlign: "center",
                      }}
                    >
                      <img
                        src={pratinjau}
                        alt="Foto daun tanaman yang siap dianalisis"
                        style={{
                          display: "block",
                          width: "100%",
                          aspectRatio: "1 / 1",
                          objectFit: "cover",
                          borderRadius: "12px",
                          background: "#17251d",
                        }}
                      />
                    </div>

                    <div className="info-file" style={{ marginTop: "1rem" }}>
                      <Ikon n="gambar" />

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ overflowWrap: "anywhere" }}>
                          {file?.name}
                        </b>

                        <div className="kecil">
                          {file ? ukuran(file.size) : ""} · Foto siap dianalisis
                        </div>
                      </div>

                      <Ikon n="centang" />
                    </div>

                    {infoFoto && (
                      <p
                        className="kecil"
                        style={{
                          textAlign: "center",
                          margin: ".75rem 0",
                        }}
                      >
                        <Ikon n="centang" /> {infoFoto}
                      </p>
                    )}

                    <button
                      className="btn sekunder penuh"
                      type="button"
                      onClick={() => inp.current?.click()}
                      disabled={proses || prosesSimpan}
                    >
                      <Ikon n="unggah" /> Ganti Foto
                    </button>
                  </>
                ) : (
                  <button
                    className="btn sekunder penuh"
                    type="button"
                    onClick={() => inp.current?.click()}
                    disabled={!aktif}
                  >
                    <Ikon n="unggah" /> Pilih Foto Daun
                  </button>
                )}
              </div>
            </div>

            <Alert>{galat}</Alert>

            <button
              className="btn primer penuh"
              disabled={!file || !jenisTanaman || proses || prosesSimpan || !aktif}
              onClick={analisis}
            >
              {proses ? (
                <>
                  <span className="muat" /> Menganalisis foto
                </>
              ) : (
                "Analisis Foto"
              )}
            </button>
          </section>

          {proses && (
            <div style={{ margin: "1rem 0" }} aria-live="polite">
              <div
                className="aksi"
                style={{ justifyContent: "space-between" }}
              >
                <span>
                  <Ikon n="info" /> Sedang menganalisis
                </span>
              </div>

              <div className="progres jalan">
                <span />
              </div>
            </div>
          )}

          {hasil && (
            <>
              <div style={{ margin: "1rem 0" }}>
                <div
                  className="aksi"
                  style={{ justifyContent: "space-between" }}
                >
                  <span>
                    <Ikon n="centang" /> Analisis selesai
                  </span>

                  <b>100%</b>
                </div>

                <div className="progres">
                  <span style={{ width: "100%" }} />
                </div>

                <p className="kecil">
                  Foto berhasil dianalisis. Hasil tersedia di bawah.
                </p>
              </div>

              <Hasil
                d={hasil}
                tanaman={tanamanDipilih?.nama || null}
              />

              <button
                className="btn primer penuh"
                style={{ marginTop: "1rem" }}
                onClick={ulang}
              >
                <Ikon n="gambar" /> Analisis foto lain
              </button>
            </>
          )}

          <section className="kartu" style={{ marginTop: "1rem" }}>
            <div className="kepala-bagian">
              <h2>Riwayat diagnosis foto AI</h2>
              <span>{riwayatFoto.length} pemeriksaan</span>
            </div>

            {riwayatFoto.length === 0 ? (
              <p className="kecil">
                Belum ada riwayat diagnosis foto.
              </p>
            ) : (
              <div className="kartu" style={{ padding: "0 1.25rem" }}>
                {riwayatFoto.slice(0, 10).map((r) => {
                  const namaTanaman =
                    daftarTanaman.find(
                      (x) => x.kode === r.jenis_tanaman
                    )?.nama || "Tanaman tidak tercatat";

                  const confidence = Math.max(
                    0,
                    Math.min(100, Number(r.confidence || 0) * 100)
                  );

                  return (
                    <details className="siklus" key={r.id}>
                      <summary
                        style={{
                          cursor: "pointer",
                          listStyle: "none",
                          position: "relative",
                          paddingRight: "3rem",
                        }}
                      >
                        <div className="atas">
                          <span className="kode">
                            {waktuLengkap(r.dibuat_pada)}
                          </span>
                        </div>

                        <h3>{r.nama_diagnosis}</h3>

                        <div className="baris-tanaman-riwayat">
                          <p className="kecil">
                            Tanaman: <b>{namaTanaman}</b>
                          </p>

                          <div className="keyakinan-riwayat">
                            <strong>{persen(r.confidence)}</strong>

                            <div className="batang-keyakinan">
                              <div
                                className="isi-keyakinan"
                                style={{
                                  width: `${confidence}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        <span
                          className="tombol-riwayat"
                          style={{
                            position: "absolute",
                            right: 0,
                            top: ".2rem",
                            width: "2.4rem",
                            height: "2.4rem",
                            borderRadius: "50%",
                            background: "var(--permukaan-2, #f1f2f1)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            transition: "transform .2s",
                          }}
                        >
                          <Ikon n="bawah" />
                        </span>
                      </summary>

                      {r.pencegahan?.length > 0 && (
                        <>
                          <b>Pencegahan:</b>

                          <ol
                            style={{
                              margin: ".4rem 0 0",
                              paddingLeft: "1.2rem",
                            }}
                          >
                            {r.pencegahan.map((x, i) => (
                              <li key={i}>{x}</li>
                            ))}
                          </ol>
                        </>
                      )}
                    </details>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Modal pengaturan foto tanaman */}
      {bukaEditor && fotoSumber && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !prosesSimpan) {
              batalEditor();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10000,
            background: "rgba(0,0,0,.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: ".5rem",
            overflow: "hidden",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="judul-editor-foto"
            style={{
              width: "min(100%, 440px)",
              maxHeight: "calc(100dvh - 1rem)",
              overflow: "hidden",
              background: "var(--permukaan, #fff)",
              color: "var(--teks, #17251d)",
              borderRadius: "16px",
              padding: "clamp(.75rem, 2.5vh, 1rem)",
              boxShadow: "0 20px 60px rgba(0,0,0,.3)",
              display: "flex",
              flexDirection: "column",
              gap: ".5rem",
            }}
          >
            <h2
              id="judul-editor-foto"
              style={{ margin: 0, fontSize: "1.2rem" }}
            >
              Atur Foto Tanaman
            </h2>

            <p className="kecil" style={{ margin: 0 }}>
              Geser foto dan atur zoom sesuai kebutuhan.
            </p>

            <div
              style={{
                position: "relative",
                width: "100%",
                height: "min(52vh, 340px)",
                minHeight: "150px",
                flex: "0 1 auto",
                background: "#17251d",
                overflow: "hidden",
                borderRadius: "10px",
              }}
            >
              <Cropper
                image={fotoSumber}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="rect"
                showGrid
                restrictPosition
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, areaPixels) =>
                  setAreaPotong(areaPixels)
                }
              />
            </div>

            <div style={{ marginTop: ".15rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: ".9rem",
                }}
              >
                <label htmlFor="zoom-foto" style={{ fontWeight: 600 }}>
                  Perbesar / perkecil
                </label>
                <b>{Math.round(zoom * 100)}%</b>
              </div>

              <input
                id="zoom-foto"
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                disabled={prosesSimpan}
                style={{
                  width: "100%",
                  accentColor: "var(--hijau-tua)",
                  margin: ".25rem 0",
                }}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >

                <button
                  type="button"
                  onClick={resetPotongan}
                  disabled={prosesSimpan}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "5px",
                    padding: "7px 0",
                    marginLeft: "auto",
                    border: "none",
                    background: "transparent",
                    color: "inherit",
                    fontSize: ".85rem",
                    fontWeight: 700,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  <Ikon n="ulang" /> Atur ulang
                </button>
              </div>
            </div>

            <Alert>{galatFile}</Alert>

            <div
              style={{
                display: "flex",
                gap: ".6rem",
                marginTop: ".15rem",
              }}
            >
              <button
                className="btn sekunder"
                type="button"
                onClick={batalEditor}
                disabled={prosesSimpan}
                style={{ flex: 1, justifyContent: "center" }}
              >
                Batal
              </button>

              <button
                className="btn primer"
                type="button"
                onClick={simpanFoto}
                disabled={!areaPotong || prosesSimpan}
                style={{ flex: 1, justifyContent: "center" }}
              >
                {prosesSimpan ? (
                  <>
                    <span className="muat" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Ikon n="centang" /> Simpan Foto
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </Portal>
  );
}


