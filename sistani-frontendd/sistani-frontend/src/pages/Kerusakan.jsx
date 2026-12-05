
import { useEffect, useState } from "react";
import { kebun, kerusakan, referensi } from "../api/index.js";
import { Alert, Field, Ikon, Judul, Portal } from "../components/ui.jsx";
import { Hasil } from "../components/Diagnosis.jsx";
import { MAKS_GEJALA, MIN_GEJALA } from "../lib/config.js";
import { persen, waktuLengkap } from "../lib/format.js";

export function RiwayatLaporan({ daftar, daftarKebun, namaSayur }) {
  if (!daftar.length) return null;

  return (
    <>
      <div className="kepala-bagian">
        <h2>Riwayat diagnosis teks</h2>
        <span>{daftar.length} laporan</span>
      </div>

      <div className="kartu" style={{ padding: "0 1.25rem" }}>
        {daftar.slice(0, 10).map((r) => {
          const ragu = r.keyakinan === "kurang_yakin";

          const kebunLaporan = daftarKebun.find(
            (x) => String(x.id) === String(r.kebun_id)
          );

          const tanaman = r.jenis_tanaman
            ? namaSayur(r.jenis_tanaman)
            : kebunLaporan
              ? namaSayur(kebunLaporan.jenis_sayur)
              : "Tidak dikaitkan ke kebun";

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
                  paddingRight: "3rem"
                }}
              >
                <div className="atas">
                  <span className="kode">
                    {waktuLengkap(r.dibuat_pada)}
                  </span>
                </div>

                <h3>
                  {ragu
                    ? "Diagnosis belum dapat dipastikan"
                    : r.nama_diagnosis}
                </h3>

                <p className="kecil">
                  {ragu ? "Status: Belum yakin" : "Status: Yakin"}
                </p>

                <div className="baris-tanaman-riwayat">
                  <p className="kecil">
                    Tanaman: <b>{tanaman}</b>
                  </p>

                  <div className="keyakinan-riwayat">
                    <strong>{persen(r.confidence)}</strong>

                    <div className="batang-keyakinan">
                      <div
                        className="isi-keyakinan"
                        style={{ width: `${confidence}%` }}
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
                    transition: "transform .2s"
                  }}
                >
                  <Ikon n="bawah" />
                </span>
              </summary>

              {r.gejala_teks && (
                <p className="kecil" style={{ marginTop: ".8rem" }}>
                  "{r.gejala_teks}"
                </p>
              )}

              {ragu ? (
                <Alert tone="waspada">
                  <p>
                    Sistem belum dapat menentukan jenis kerusakan tanaman
                    dengan cukup yakin. Jangan menggunakan hasil ini sebagai
                    dasar untuk memberikan obat atau pestisida. Coba jelaskan
                    gejala dengan lebih terperinci.
                  </p>
                  <p>
                    Silakan kirimkan ulang keluhan dengan menjelaskan gejala
                    spesifik pada tanaman Anda dan jenis tanaman tersebut
                    agar dapat dianalisis dengan benar.
                  </p>
                </Alert>
              ) : r.penanganan?.length > 0 ? (
                <>
                  <b>Penanganan:</b>
                  <ol
                    style={{
                      margin: ".4rem 0 0",
                      paddingLeft: "1.2rem"
                    }}
                  >
                    {r.penanganan.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ol>
                </>
              ) : null}
            </details>
          );
        })}
      </div>
    </>
  );
}

export default function Kerusakan() {
  const [daftarKebun, setDaftarKebun] = useState([]);
  const [ref_, setRef] = useState(null);
  const [kebunId, setKebunId] = useState("");
  const [gejala, setGejala] = useState("");
  const [sentuh, setSentuh] = useState(false);
  const [kirim, setKirim] = useState(false);
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState(null);
  const [riwayat, setRiwayat] = useState([]);

  const muatRiwayat = () =>
    kerusakan
      .riwayat()
      .then((daftar) =>
        setRiwayat(daftar.filter((r) => r.metode === "teks"))
      )
      .catch(() => {});

  useEffect(() => {
    kebun.daftar().then(setDaftarKebun).catch(() => {});
    referensi().then(setRef).catch(() => {});
    muatRiwayat();
  }, []);

  const k = daftarKebun.find(
    (x) => String(x.id) === kebunId
  );

  const namaSayur = (kode) =>
    ref_?.jenis_sayur?.find((x) => x.kode === kode)?.nama ||
    String(kode).replace(/_/g, " ");

  // Menghitung huruf, angka, dan spasi.
  // Tanda baca tidak dihitung.
  const teksValid = gejala.trim();

  const jumlahKarakterValid = (
    teksValid.match(/[\p{L}\p{N}\s]/gu) || []
  ).length;

  // Satu perhitungan untuk validasi dan penghitung.
  const kurang = MIN_GEJALA - jumlahKarakterValid;

  const salahGejala =
    sentuh && teksValid.length === 0
      ? "Kolom belum diisi."
      : sentuh && kurang > 0
        ? `Tambahkan minimal ${kurang} karakter lagi.`
        : "";

  const submit = async (e) => {
    e.preventDefault();
    setSentuh(true);
    setGalat("");

    if (kurang > 0) return;

    setKirim(true);

    try {
      const d = await kerusakan.teks(
        gejala.trim(),
        kebunId ? Number(kebunId) : null
      );

      setHasil(d);
      muatRiwayat();

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setGalat(err.fields?.gejala || err.message);
    } finally {
      setKirim(false);
    }
  };

  const ulang = () => {
    setHasil(null);
    setGejala("");
    setSentuh(false);
    setGalat("");
  };

  return (
    <Portal aktif="/kerusakan" krumb="Laporan Kerusakan">
      <Judul
        eyebrow="Layanan pertanian"
        judul="Laporan kerusakan tanaman"
        sub="Laporkan kondisi tanaman agar tindak lanjut dapat dilakukan dengan informasi yang lengkap. Gratis untuk semua petani."
      />

      {hasil ? (
        <>
          <Hasil
            d={hasil}
            tanaman={
              k
                ? `${namaSayur(k.jenis_sayur)} · ${k.nama_kebun}`
                : null
            }
          />

          <button
            className="btn primer penuh"
            style={{ marginTop: "1rem" }}
            onClick={ulang}
          >
            Laporkan kerusakan lain
          </button>
        </>
      ) : (
        <>
          <form
            className="kartu"
            onSubmit={submit}
            noValidate
          >
            <h2>Detail kejadian</h2>

            <p className="kecil">
              Tanda * menunjukkan kolom wajib.
            </p>

            <Alert>{galat}</Alert>

            <Field
              label="Kebun"
              hint={
                k
                  ? `${namaSayur(k.jenis_sayur)} · ${k.lokasi}`
                  : "Pilih kebun yang tanamannya bermasalah (opsional), agar laporan tercatat pada kebun itu."
              }
            >
              <select
                value={kebunId}
                onChange={(e) => setKebunId(e.target.value)}
              >
                <option value="">Tidak dikaitkan ke kebun</option>

                {daftarKebun.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nama_kebun}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Deskripsi kerusakan"
              wajib
              error={salahGejala}
              hint="Sebutkan nama tanaman, gejala yang terlihat (warna atau bagian tanaman yang berubah), kapan gejala mulai muncul, dan apakah terdapat hama atau serangga. Minimal 30 karakter berupa huruf, angka, dan spasi. Tanda baca seperti titik dan koma tidak dihitung."
            >
              <textarea
                rows={6}
                maxLength={MAKS_GEJALA}
                value={gejala}
                onChange={(e) => setGejala(e.target.value)}
                onBlur={() => setSentuh(true)}
                placeholder="Contoh: Daun cabai saya menguning sejak tiga hari lalu. Ada bercak cokelat pada beberapa daun dan serangga kecil di bawah daun."
              />
            </Field>

            <div
              className="ringkas-daftar"
              style={{ margin: "-.6rem 0 0" }}
            >
              <span className="kecil">
                Minimal {MIN_GEJALA} karakter
              </span>

              <span className="kecil">
                {jumlahKarakterValid} / {MAKS_GEJALA}
              </span>
            </div>

            <button
              className="btn primer penuh"
              style={{ marginTop: "1rem" }}
              disabled={kirim || kurang > 0}
            >
              {kirim ? "Menganalisis..." : "Kirim laporan"}
            </button>
          </form>
        </>
      )}

      <RiwayatLaporan
        daftar={riwayat}
        daftarKebun={daftarKebun}
        namaSayur={namaSayur}
      />
    </Portal>
  );
}
