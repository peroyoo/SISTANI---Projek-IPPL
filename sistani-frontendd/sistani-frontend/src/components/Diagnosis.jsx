import { Alert, Ikon } from "./ui.jsx";
import { persen } from "../lib/format.js";

const Nomor = ({ daftar }) => (
  <ol className="langkah-nomor">
    {(daftar || []).map((x, i) => (
      <li key={i}><span>{x}</span></li>
    ))}
  </ol>
);

export function Hasil({ d, tanaman }) {
  const ragu = d.keyakinan === "kurang_yakin";
  const hasilTeks = d.metode === "teks";
  const sembunyikanDetail = hasilTeks && ragu;
  const p = Math.round((d.confidence || 0) * 100);

  return (
    <section className="kartu hasil">
      <div className={`kepala-hasil${ragu ? " ragu" : ""}`}>
        <p className="eyebrow">
          Hasil {hasilTeks ? "pengecekan teks" : "deteksi foto"} · indikasi awal
        </p>

        <h2>
          {sembunyikanDetail
            ? "Diagnosis belum dapat dipastikan"
            : d.nama_diagnosis}
        </h2>

        {tanaman && (
          <p className="kecil" style={{ margin: "0 0 .6rem" }}>
            Tanaman: {tanaman}
          </p>
        )}

        <div className="aksi" style={{ alignItems: "center" }}>
          <span className="persen">{p}%</span>
          <span className={`lencana${ragu ? " kuning" : ""}`}>
            {ragu ? "Belum yakin" : "Yakin"}
          </span>
        </div>

        <div
          className="meter"
          role="img"
          aria-label={`Tingkat keyakinan ${p} persen`}
        >
          <span style={{ width: `${p}%` }} />
        </div>

        <p className="kecil" style={{ margin: 0 }}>
          Tingkat keyakinan sistem terhadap hasil ini.
        </p>
      </div>

      <div className="badan-hasil">
        {sembunyikanDetail && (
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
        )}

        {!sembunyikanDetail && ragu && (
          <Alert tone="waspada">
            AI belum cukup yakin dengan diagnosis utama.
            Hasil ini masih perlu diperiksa kembali.
          </Alert>
        )}

        {!sembunyikanDetail && d.saran && (
          <Alert tone="waspada">{d.saran}</Alert>
        )}

        {d.gejala_teks && (
          <>
            <h3>Laporan Anda</h3>
            <p>“{d.gejala_teks}”</p>
          </>
        )}

        {!sembunyikanDetail && d.alternatif?.length > 0 && (
          <>
            <h3>Kemungkinan penyakit lainnya</h3>
            <div style={{ display: "grid", gap: ".75rem" }}>
              {d.alternatif.map((a, i) => (
                <div
                  key={i}
                  className="kartu"
                  style={{ padding: "1rem" }}
                >
                  <b>{a.nama}</b>
                  <p className="kecil" style={{ margin: ".4rem 0 0" }}>
                    Tingkat kemungkinan: {persen(a.confidence)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {!sembunyikanDetail && d.penyebab && (
          <>
            <h3>Kemungkinan penyebab</h3>
            <p>{d.penyebab}</p>
          </>
        )}

        {!sembunyikanDetail && d.penanganan?.length > 0 && (
          <>
            <h3>Penanganan awal</h3>
            <Nomor daftar={d.penanganan} />
          </>
        )}

        {!sembunyikanDetail && d.pencegahan?.length > 0 && (
          <>
            <h3>Pencegahan</h3>
            <Nomor daftar={d.pencegahan} />
          </>
        )}

        <div className="pesan waspada peringatan-ai">
          <Ikon n="segitiga" />
          <div>
            <b>Bukan diagnosis definitif</b>
            <p>
              Hasil ini merupakan saran awal AI dan dapat keliru.
              Konsultasikan dengan penyuluh pertanian sebelum menentukan
              tindakan atau memakai pestisida.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

