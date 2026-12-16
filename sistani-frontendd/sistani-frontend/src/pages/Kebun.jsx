import { useCallback, useEffect, useState } from "react";
import { kebun, referensi } from "../api/index.js";
import { useAuth } from "../context/Auth.jsx";
import { Alert, Dialog, Field, Ikon, Judul, Konfirmasi, Kosong, Memuat, Portal, toast } from "../components/ui.jsx";
import { hariIniISO, kodeKebun, tanggalPendek, waktuWITA } from "../lib/format.js";

const KOSONG = { nama_kebun: "", jenis_sayur: "", tanggal_tanam: "", jenis_tanah: "", lokasi: "" };



function Form({ ref_, awal, onSimpan, onBatal }) {
  const [f, setF] = useState(() => awal || {
    ...KOSONG,
    jenis_sayur: ref_.jenis_sayur[0]?.kode || "",
    jenis_tanah: ref_.jenis_tanah[0]?.kode || "",
    latitude: null,
    longitude: null,
  });

  const [kota, setKota] = useState("");
  const [kotaDipilih, setKotaDipilih] = useState(null);
  const [saranKota, setSaranKota] = useState([]);
  const [desaList, setDesaList] = useState([]);
  const [desaDipilih, setDesaDipilih] = useState("");
  const [cariDesa, setCariDesa] = useState("");
  const [saranDesaTerbuka, setSaranDesaTerbuka] = useState(false);
  const [cariKotaMemuat, setCariKotaMemuat] = useState(false);
  const [desaMemuat, setDesaMemuat] = useState(false);
  const [lokasiDiubah, setLokasiDiubah] = useState(false);
  const [galat, setGalat] = useState({});
  const [umum, setUmum] = useState("");
  const [kirim, setKirim] = useState(false);

  const ubah = (k) => (e) => {
    const nilai = e.target.value;
    setF((sebelumnya) => ({ ...sebelumnya, [k]: nilai }));
    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan[k];
      return salinan;
    });
    setUmum("");
  };

  // Mencari kota/kabupaten secara otomatis saat pengguna mengetik.
  useEffect(() => {
    if (kotaDipilih || kota.trim().length < 2) {
      setSaranKota([]);
      setCariKotaMemuat(false);
      return;
    }

    let batal = false;

    const timer = setTimeout(async () => {
      setCariKotaMemuat(true);

      try {
        const data = await kebun.cariKota(kota.trim());

        if (!batal) {
          setSaranKota(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!batal) {
          setSaranKota([]);
          setUmum("Daftar kota/kabupaten belum berhasil dimuat. Coba lagi.");
        }
      } finally {
        if (!batal) setCariKotaMemuat(false);
      }
    }, 350);

    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, [kota, kotaDipilih]);

  const ubahKota = (e) => {
    const nilai = e.target.value;

    setKota(nilai);
    setKotaDipilih(null);
    setDesaList([]);
    setDesaDipilih("");
    setCariDesa("");
    setSaranDesaTerbuka(false);
    setLokasiDiubah(Boolean(nilai.trim()));
    setUmum("");

    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan.kota;
      delete salinan.lokasi;
      delete salinan.desa;
      return salinan;
    });

    // Jika kolom dikosongkan saat edit, pertahankan lokasi lama.
    if (!nilai.trim() && awal) {
      setF((sebelumnya) => ({
        ...sebelumnya,
        lokasi: awal.lokasi,
        latitude: awal.latitude,
        longitude: awal.longitude,
      }));
    }
  };

  const pilihKota = async (p) => {
    setKota(p.nama);
    setKotaDipilih(p);
    setSaranKota([]);
    setLokasiDiubah(true);
    setDesaDipilih("");
    setCariDesa("");
    setDesaList([]);
    setSaranDesaTerbuka(false);
    setUmum("");

    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan.desa;
      delete salinan.lokasi;
      return salinan;
    });

    // Koordinat kota menjadi lokasi cadangan.
    setF((sebelumnya) => ({
      ...sebelumnya,
      lokasi: p.nama,
      latitude: p.latitude,
      longitude: p.longitude,
    }));

    setDesaMemuat(true);

    try {
      const data = await kebun.daftarDesa(p.id);
      setDesaList(Array.isArray(data) ? data : []);
    } catch (err) {
      setDesaList([]);
      setUmum("Daftar desa/kelurahan belum berhasil dimuat. Coba pilih kota lagi.");
    } finally {
      setDesaMemuat(false);
    }
  };

  const pilihDesa = (desa) => {
    setDesaDipilih(desa.id);
    setSaranDesaTerbuka(false);
    setUmum("");

    setCariDesa(`${desa.nama} — ${desa.kecamatan}`);

    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan.desa;
      delete salinan.lokasi;
      return salinan;
    });

    setF((sebelumnya) => ({
      ...sebelumnya,
      lokasi: `${desa.nama}, ${desa.kecamatan}, ${kotaDipilih.nama}`,
      latitude: desa.latitude,
      longitude: desa.longitude,
    }));
  };

  const tidakIsiDesa = () => {
    setDesaDipilih("__kosong__");
    setCariDesa("Tidak ingin mengisi");
    setSaranDesaTerbuka(false);
    setUmum("");

    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan.desa;
      delete salinan.lokasi;
      return salinan;
    });

    setF((sebelumnya) => ({
      ...sebelumnya,
      lokasi: kotaDipilih.nama,
      latitude: kotaDipilih.latitude,
      longitude: kotaDipilih.longitude,
    }));
  };

  const ubahCariDesa = (e) => {
    const nilai = e.target.value;

    setCariDesa(nilai);
    setDesaDipilih("");
    setSaranDesaTerbuka(true);

    if (kotaDipilih) {
      setF((sebelumnya) => ({
        ...sebelumnya,
        lokasi: kotaDipilih.nama,
        latitude: kotaDipilih.latitude,
        longitude: kotaDipilih.longitude,
      }));
    }

    setGalat((sebelumnya) => {
      const salinan = { ...sebelumnya };
      delete salinan.desa;
      return salinan;
    });
  };

  const desaTersaring = desaList.filter((d) =>
    `${d.nama} ${d.kecamatan}`.toLowerCase().includes(cariDesa.toLowerCase())
  );

  const submit = async (e) => {
    e.preventDefault();
    const g = {};

    if (f.nama_kebun.trim().length < 2) {
      g.nama_kebun = "Nama kebun minimal 2 karakter.";
    }

    if (!f.jenis_sayur) g.jenis_sayur = "Pilih jenis sayur.";

    if (!f.tanggal_tanam) {
      g.tanggal_tanam = "Tanggal tanam wajib diisi.";
    } else if (Number(f.tanggal_tanam.slice(0, 4)) < 1900) {
      g.tanggal_tanam = "Tahun tanam tidak boleh sebelum 1900.";
    } else if (f.tanggal_tanam > hariIniISO()) {
      g.tanggal_tanam = "Tanggal tanam tidak boleh di masa depan.";
    }

    if (!f.jenis_tanah) g.jenis_tanah = "Pilih jenis tanah.";

    if (!awal || lokasiDiubah) {
      if (kota.trim().length < 2) {
        g.kota = "Isi nama kota/kabupaten minimal 2 karakter.";
      } else if (!kotaDipilih) {
        g.kota = "Pilih kota/kabupaten dari daftar yang muncul.";
      } else {
        if (!desaDipilih) {
          g.desa = "Pilih desa/kelurahan atau pilih Tidak ingin mengisi.";
        }

        if (f.latitude == null || f.longitude == null) {
          g.lokasi = "Koordinat lokasi belum tersedia. Pilih lokasi lagi.";
        }
      }
    } else if (!f.lokasi || f.latitude == null || f.longitude == null) {
      g.lokasi = "Lokasi kebun belum tersedia.";
    }

    setGalat(g);
    setUmum("");

    if (Object.keys(g).length) return;

    setKirim(true);

    try {
      await onSimpan({
        ...f,
        nama_kebun: f.nama_kebun.trim(),
      });
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) {
        setGalat(err.fields);
      } else {
        setUmum("Data kebun belum berhasil disimpan. Periksa koneksi internet lalu coba lagi.");
      }

      setKirim(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <h2>{awal ? "Ubah data kebun" : "Tambah data kebun"}</h2>
      <Alert>{umum}</Alert>

      <Field label="Nama kebun" wajib error={galat.nama_kebun}>
        <input
          value={f.nama_kebun}
          onChange={ubah("nama_kebun")}
          placeholder="Contoh: Kebun Sukamaju"
          maxLength={100}
        />
      </Field>

      <div className="dua-kolom">
        <Field label="Jenis sayur" wajib error={galat.jenis_sayur}>
          <select value={f.jenis_sayur} onChange={ubah("jenis_sayur")}>
            {ref_.jenis_sayur.map((s) => (
              <option key={s.kode} value={s.kode}>{s.nama}</option>
            ))}
          </select>
        </Field>

        <Field label="Jenis tanah" wajib error={galat.jenis_tanah}>
          <select value={f.jenis_tanah} onChange={ubah("jenis_tanah")}>
            {ref_.jenis_tanah.map((s) => (
              <option key={s.kode} value={s.kode}>{s.nama}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Tanggal tanam" wajib error={galat.tanggal_tanam}>
        <input
          type="date"
          min="1900-01-01"
          max={hariIniISO()}
          value={f.tanggal_tanam}
          onChange={ubah("tanggal_tanam")}
        />
      </Field>

      {awal && !lokasiDiubah && (
        <p className="kecil">
          Lokasi saat ini: <strong>{awal.lokasi}</strong>.
          Biarkan kolom kota/kabupaten kosong jika tidak ingin mengubah lokasi.
        </p>
      )}


      <Field label="Kota / kabupaten" wajib={!awal || lokasiDiubah} error={galat.kota}>
        <input
          value={kota}
          onChange={ubahKota}
          placeholder="Ketik nama kota/kabupaten, contoh: Balikpapan"
          maxLength={100}
          autoComplete="off"
        />
      </Field>

<p className="kecil" style={{ marginTop: "-.5rem", marginBottom: ".7rem" }}>
  Data lokasi digunakan SISTANI untuk menyesuaikan informasi cuaca
  dan membantu memperkirakan waktu panen berdasarkan wilayah kebun.
</p>

      {cariKotaMemuat && (
        <p className="kecil">Sedang mencari kota/kabupaten...</p>
      )}

      {saranKota.length > 0 && (
        <div style={{ marginTop: "-.5rem", marginBottom: "1rem", display: "grid", gap: ".4rem" }}>
          <strong className="kecil">Pilih kota/kabupaten:</strong>

          {saranKota.map((p) => (
            <button
              type="button"
              className="btn sekunder"
              key={p.id}
              onClick={() => pilihKota(p)}
              style={{
                textAlign: "left",
                height: "auto",
                padding: ".75rem",
              }}
            >
              <strong>{p.nama}</strong>
              <small>{p.provinsi}</small>
            </button>
          ))}
        </div>
      )}

      {kota.trim().length >= 2 &&
        !kotaDipilih &&
        !cariKotaMemuat &&
        saranKota.length === 0 && (
          <p className="kecil">
            Belum ada pilihan yang cocok. Coba periksa ejaan nama kota/kabupaten.
          </p>
        )}


{kotaDipilih && (
  <>
    <Field label="Desa / kelurahan" wajib error={galat.desa}>
      <input
        type="text"
        value={cariDesa}
        onChange={ubahCariDesa}
        onFocus={() => setSaranDesaTerbuka(true)}
        onClick={() => setSaranDesaTerbuka(true)}
        placeholder="Ketik nama desa/kelurahan atau pilih dari daftar"
        autoComplete="off"
        disabled={desaMemuat}
      />
    </Field>

    <p className="kecil" style={{ marginTop: "-.5rem", marginBottom: ".7rem" }}>
      Jika desa/kelurahan tidak ditemukan, pilih "Tidak ingin mengisi".
    </p>

    {desaMemuat && (
      <p className="kecil">Sedang memuat daftar desa/kelurahan...</p>
    )}


{!desaMemuat && saranDesaTerbuka && (
  <div style={{
    marginTop: "-.3rem",
    marginBottom: "1rem",
    display: "grid",
    gap: ".4rem",
    maxHeight: "220px",
    overflowY: "auto",
    border: "1px solid var(--garis, #ddd)",
    borderRadius: ".6rem",
    padding: ".6rem",
  }}>
    <button
      type="button"
      className="btn sekunder"
      onClick={tidakIsiDesa}
      style={{
        textAlign: "center",
        height: "auto",
        padding: ".75rem",
        display: "grid",
        justifyItems: "center",
        gap: ".2rem",
      }}
    >
      <strong>Tidak ingin mengisi</strong>
      <span style={{ fontWeight: "200", textAlign: "center" }}>
        Gunakan lokasi kota/kabupaten saja
      </span>
    </button>

    <strong className="kecil">Daftar desa/kelurahan:</strong>

    {desaTersaring.map((d) => (
      <button
        type="button"
        className="btn sekunder"
        key={d.id}
        onClick={() => pilihDesa(d)}
        style={{
          textAlign: "left",
          height: "auto",
          padding: ".65rem",
        }}
      >
        <strong>{d.nama}</strong>
        <small>{d.kecamatan}</small>
      </button>
    ))}

    {desaTersaring.length === 0 && (
      <p className="kecil">
        Desa/kelurahan tidak ditemukan. Silakan pilih
        Tidak ingin mengisi jika ingin menggunakan lokasi kota/kabupaten saja.
      </p>
    )}
  </div>
)}
  </>
)}

      {galat.lokasi && (
        <p style={{ color: "var(--bahaya, #dc2626)", fontSize: ".875rem", marginTop: ".5rem" }}>
          {galat.lokasi}
        </p>
      )}

      {kotaDipilih && (
        <p className="kecil" style={{ marginTop: ".5rem" }}>
          Lokasi cuaca yang digunakan: <strong>{f.lokasi}</strong>
        </p>
      )}

      <div className="dialog-aksi">
        <button type="button" className="btn sekunder" onClick={onBatal}>
          Batal
        </button>
        <button className="btn primer" disabled={kirim}>
          {kirim ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </form>
  );
}


export default function Kebun() {
  const { sesi } = useAuth();
  const [daftar, setDaftar] = useState(null);
  const [prediksiTersimpan, setPrediksiTersimpan] = useState({});
  const [ref_, setRef] = useState(null);
  const [galat, setGalat] = useState("");
  const [form, setForm] = useState(null); // null | "baru" | objek kebun
  const [hapus, setHapus] = useState(null);
  const [cari, setCari] = useState("");
  const [naik, setNaik] = useState(true);

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const [d, r] = await Promise.all([kebun.daftar(), referensi()]);
      const hasilRiwayat = await Promise.allSettled(
        d.map((k) => kebun.riwayatPrediksi(k.id))
      );
      const tersimpan = {};
      hasilRiwayat.forEach((h, i) => {
        if (h.status === "fulfilled") {
          tersimpan[d[i].id] = h.value?.[0] || null;
        }
      });
      setPrediksiTersimpan(tersimpan);
      setDaftar(d);
      setRef(r);
    } catch (e) {
      setGalat(e.message);
      setDaftar((x) => x ?? []);
    }
  }, []);
  useEffect(() => { muat(); }, [muat]);
  useEffect(() => {
    if (ref_ && window.location.hash.includes("tambah=1")) setForm("baru");
  }, [ref_]);

  const simpan = async (data) => {
    if (form === "baru") await kebun.tambah(data);
    else await kebun.ubah(form.id, data);
    toast(form === "baru" ? "Kebun berhasil ditambahkan." : "Data kebun diperbarui.");
    setForm(null);
    await muat();
  };

  const konfirmasiHapus = async () => {
    const k = hapus;
    setHapus(null);
    try {
      await kebun.hapus(k.id);
      toast("Kebun dihapus.");
      await muat();
    } catch (e) {
      toast(e.message, "galat");
    }
  };

  const nama = (list, kode) => list?.find((x) => x.kode === kode)?.nama || String(kode).replace(/_/g, " ");
  const tampil = (daftar || [])
    .filter((k) => `${k.nama_kebun} ${k.lokasi}`.toLowerCase().includes(cari.toLowerCase()))
    .sort((a, b) => (naik ? 1 : -1) * a.nama_kebun.localeCompare(b.nama_kebun, "id"));

  const urutanKebun = new Map((daftar || []).slice().sort((a, b) => a.id - b.id).map((k, i) => [k.id, i + 1]));

  return (
    <Portal aktif="/kebun" krumb="Data Kebun">
      <Judul judul="Data Kebun" sub="Kelola informasi lahan dan komoditas yang Anda tanam." />
      <Alert>{galat}</Alert>
      {daftar === null && <Memuat teks="Memuat data kebun" />}
      {daftar && (
        <>
          <div className="ringkas-daftar">
            <div><strong>{daftar.length} kebun terdaftar</strong></div>
            <button className="btn primer" disabled={!ref_} onClick={() => setForm("baru")}><Ikon n="tambah" /> Tambah Data</button>
          </div>
          <label className="cari">
            <Ikon n="cari" />
            <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama kebun atau lokasi..." aria-label="Cari kebun" />
          </label>
          <div className="ringkas-daftar" style={{ marginBottom: ".8rem" }}>
            <span className="kecil">Menampilkan {tampil.length} dari {daftar.length} kebun</span>
            <button className="btn teks kecil" onClick={() => setNaik(!naik)}>Nama kebun {naik ? "A-Z" : "Z-A"}</button>
          </div>
          {daftar.length === 0 && !galat && (
            <Kosong judul="Belum ada kebun" teks="Tambahkan kebun pertama Anda: cukup jenis sayur, tanggal tanam, jenis tanah, dan lokasi." />
          )}
          {daftar.length > 0 && tampil.length === 0 && <p className="kecil">Tidak ada kebun yang cocok dengan pencarian.</p>}
          {tampil.map((k) => (
            <article className="kartu-kebun" key={k.id}>
              <div className="badan">
                <div className="baris-id"><span>{kodeKebun(urutanKebun.get(k.id))}</span><span className="lencana">Aktif</span></div>
                <p className="ket">Nama Kebun</p>
                <p className="nilai-besar">{k.nama_kebun}</p>
                <p className="ket">Lokasi</p>
                <p className="nilai-lokasi"><Ikon n="pin" /> {k.lokasi}</p>
                <div className="dua">
                  <div><p className="ket">Komoditas</p><strong>{nama(ref_?.jenis_sayur, k.jenis_sayur)}</strong></div>
                  <div><p className="ket">Jenis tanah</p><strong>{nama(ref_?.jenis_tanah, k.jenis_tanah)}</strong></div>
                </div>
                <p className="ket" style={{ marginTop: ".8rem" }}>Ditanam {tanggalPendek(k.tanggal_tanam)}</p>
                {prediksiTersimpan[k.id]?.tanggal_hitung && (
                  <p className="kecil" style={{ marginTop: ".5rem" }}>
                    Perkiraan panen terakhir diperbarui {waktuWITA(prediksiTersimpan[k.id].tanggal_hitung)} WITA
                  </p>
                )}
              </div>
              <div className="kaki">
                <span className="kecil">Milik {sesi.nama}</span>
                <span className="aksi">
                  <button className="btn teks" onClick={() => setForm(k)}><Ikon n="pensil" /> Edit</button>
                  <button className="btn teks merah" onClick={() => setHapus(k)}><Ikon n="sampah" /> Hapus</button>
                </span>
              </div>
            </article>
          ))}
          <div className="baris-info"><Ikon n="info" /><span>Perbarui data kebun jika komoditas atau tanggal tanam berubah agar perkiraan panen tetap akurat.</span></div>
        </>
      )}

      <Dialog buka={!!form && !!ref_} onTutup={() => setForm(null)} label="Formulir kebun">
        {form && ref_ && (
          <Form ref_={ref_} onBatal={() => setForm(null)} onSimpan={simpan}
            awal={form === "baru" ? null : {
              nama_kebun: form.nama_kebun, jenis_sayur: form.jenis_sayur, tanggal_tanam: form.tanggal_tanam,
              jenis_tanah: form.jenis_tanah, lokasi: form.lokasi,
              latitude: form.latitude, longitude: form.longitude,
            }} />
        )}
      </Dialog>
      <Konfirmasi buka={!!hapus} judul="Hapus kebun ini?" bahaya tombol="Hapus kebun"
        isi={hapus ? `Data ${hapus.nama_kebun} beserta riwayat perkiraannya akan dihapus dan tidak bisa dikembalikan.` : ""}
        onYa={konfirmasiHapus} onBatal={() => setHapus(null)} />
    </Portal>
  );
}




