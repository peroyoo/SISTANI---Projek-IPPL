
import { useCallback, useEffect, useRef, useState } from "react";
import { premium as api } from "../api/index.js";
import { useAuth } from "../context/Auth.jsx";
import { Alert, Ikon, Judul, Memuat, Portal, toast } from "../components/ui.jsx";
import { rupiah, tanggalPendek, waktuLengkap } from "../lib/format.js";

const STATUS = {
  menunggu: ["Menunggu pembayaran", "kuning"],
  disetujui: ["Berhasil", ""],
  ditolak: ["Tidak berhasil", "merah"],
};

const MANFAAT = [
  "Deteksi penyakit tanaman daun dari foto",
  "Hasil diagnosis lebih akurat melalui analisis gambar AI",
  "Rekomendasi penanganan lebih spesifik",
];

const BATAS_PEMBAYARAN_MS = 15 * 60 * 1000;

function formatHitungMundur(ms) {
  const totalDetik = Math.ceil(ms / 1000);
  const menit = Math.floor(totalDetik / 60);
  const detik = totalDetik % 60;

  return `${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;
}

export default function Premium() {
  const { muatPremium } = useAuth();

  const [st, setSt] = useState(null);
  const [riwayat, setRiwayat] = useState([]);
  const [galat, setGalat] = useState("");
  const [umum, setUmum] = useState("");
  const [kirim, setKirim] = useState(false);
  const [memperbarui, setMemperbarui] = useState(false);
  const [waktuSekarang, setWaktuSekarang] = useState(Date.now());
  const sinkronisasiBerjalan = useRef(false);
  const muat = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        api.status(),
        api.riwayat(),
      ]);

      setSt(s);
      setRiwayat(r);
      muatPremium();
      setGalat("");
    } catch (e) {
      setGalat(e.message);
    }
  }, [muatPremium]);

  useEffect(() => {
    muat();
  }, [muat]);

  const bayar = async () => {
    setUmum("");
    setKirim(true);

    try {
      const data = await api.checkout();

      if (!data?.redirect_url) {
        throw new Error("Halaman pembayaran belum tersedia. Silakan coba kembali.");
      }

      window.location.assign(data.redirect_url);
    } catch (err) {
      setUmum(err.message || "Pembayaran belum berhasil dibuat. Silakan coba kembali.");
      setKirim(false);
    }
  };

  const perbaruiPembayaran = async () => {
    setUmum("");
    setMemperbarui(true);

    try {
      const hasil = await api.sinkronisasi();
      await muat();

      if (hasil.jumlah_diperbarui > 0) {
        toast("Status pembayaran berhasil diperbarui.");
      } else {
        toast("Belum ada perubahan status pembayaran.");
      }
    } catch (err) {
      setUmum(
        err.message ||
        "Belum berhasil memeriksa pembayaran. Silakan coba kembali."
      );
    } finally {
      setMemperbarui(false);
    }
  };

  const aktif = st?.premium_aktif;
  const menunggu = st?.pembayaran_terakhir?.status === "menunggu";

  useEffect(() => {
  if (!menunggu) return;

  let masihAktif = true;

  const periksaPembayaran = async () => {
    if (sinkronisasiBerjalan.current) return;

    sinkronisasiBerjalan.current = true;

    try {
      await api.sinkronisasi();

      if (masihAktif) {
        await muat();
      }
    } catch {
      // Pemeriksaan berikutnya akan mencoba kembali.
    } finally {
      sinkronisasiBerjalan.current = false;
    }
  };

  // Periksa langsung saat status menunggu terdeteksi.
  periksaPembayaran();

  // Ulangi setiap 5 detik.
  const interval = setInterval(periksaPembayaran, 5000);

  return () => {
    masihAktif = false;
    clearInterval(interval);
  };
}, [menunggu, muat]);

  const waktuDibuat = Date.parse(
    st?.pembayaran_terakhir?.dibuat_pada || ""
  );

  const batasWaktu = Number.isFinite(waktuDibuat)
    ? waktuDibuat + BATAS_PEMBAYARAN_MS
    : null;

  const sisaWaktu = batasWaktu === null
    ? null
    : Math.max(0, batasWaktu - waktuSekarang);

  useEffect(() => {
    if (!menunggu) return;

    const interval = setInterval(() => {
      setWaktuSekarang(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [menunggu]);

  const bolehPerbarui = sisaWaktu !== null && sisaWaktu <= 0;

  return (
    <Portal aktif="/premium" krumb="Premium">
      <Judul
        eyebrow="Layanan premium"
        judul={aktif ? "SISTANI Premium Anda" : "Upgrade ke SISTANI Premium"}
        sub={
          aktif
            ? "Nikmati seluruh manfaat layanan Premium SISTANI."
            : "Deteksi indikasi penyakit daun tanaman melalui analisis foto AI."
        }
      />

      {!st && !galat && <Memuat teks="Memuat status paket" />}

      {galat && !st && (
        <Alert tone="bahaya" judul="Belum dapat memuat Premium">
          {galat}
        </Alert>
      )}

      {st && (
        <>
          {aktif ? (
            <section className="kartu premium-aktif">
              <div className="premium-aktif-atas">
                <span className="lencana">PREMIUM AKTIF</span>
                <Ikon n="centang" />
              </div>

              <h2>Terima kasih telah menggunakan SISTANI Premium!</h2>
              <p>Akun Anda sudah aktif dan seluruh fitur Premium telah terbuka.</p>

              <div className="premium-aktif-tanggal">
                <span>Berlaku sampai</span>
                <strong>{tanggalPendek(st.premium_sampai)}</strong>
              </div>

              <div className="daftar-centang">
                {MANFAAT.map((m) => (
                  <div key={m}>
                    <Ikon n="centang" /> {m}
                  </div>
                ))}
              </div>
            </section>
          ) : menunggu ? (
            <Alert tone="waspada" judul="Menunggu pembayaran">
              <p>
                Silakan selesaikan pembayaran melalui halaman Midtrans.
                Waktu pembayaran adalah 15 menit sejak transaksi dibuat.
              </p>

              {sisaWaktu !== null && sisaWaktu > 0 && (
                <div className="pesan info" style={{ margin: "1rem 0" }}>
                  <Ikon n="info" />
                  <span>
                    Sisa waktu pembayaran:{" "}
                    <strong>{formatHitungMundur(sisaWaktu)}</strong>.
                    Tombol perbarui status akan tersedia setelah waktu ini habis.
                  </span>
                </div>
              )}

              {sisaWaktu === 0 && (
                <div className="pesan info" style={{ margin: "1rem 0" }}>
                  <Ikon n="info" />
                  <span>
                    Waktu pembayaran telah berakhir. Silakan perbarui status
                    pembayaran untuk memeriksa hasilnya.
                  </span>
                </div>
              )}

              {sisaWaktu === null && (
                <p>
                  Waktu transaksi belum dapat dibaca. Silakan muat ulang halaman.
                </p>
              )}

              {umum && <p>{umum}</p>}

              <button
                type="button"
                className="btn primer"
                disabled={memperbarui || !bolehPerbarui}
                onClick={perbaruiPembayaran}
              >
                {memperbarui
                  ? "Memeriksa pembayaran..."
                  : bolehPerbarui
                    ? "Perbarui status pembayaran"
                    : `Perbarui status pembayaran (${sisaWaktu === null ? "--:--" : formatHitungMundur(sisaWaktu)})`}
              </button>
            </Alert>
          ) : (
            <Alert tone="waspada" judul="Premium belum aktif">
              Paket Premium belum aktif. Anda dapat melanjutkan pembayaran melalui Midtrans untuk mengaktifkan fitur Premium.
            </Alert>
          )}

          <div className="kepala-bagian">
            <h2>Paket premium</h2>
          </div>

          <div className="paket-pilih">
            <div className="judul-kartu">
              <h3>Bulanan</h3>
              <span className="lencana">Dipilih</span>
            </div>

            <div className="harga">
              {rupiah(st.harga)} <small>/ {st.durasi_hari} hari</small>
            </div>

            <p className="kecil" style={{ margin: 0 }}>
              Pembayaran satu kali per periode, tanpa langganan otomatis.
            </p>

            <ul className="daftar-centang">
              <li><Ikon n="centang" /> Semua fitur paket Dasar</li>
              {MANFAAT.map((m) => (
                <li key={m}>
                  <Ikon n="centang" /> {m}
                </li>
              ))}
            </ul>
          </div>

          {!aktif && !menunggu && (
            <>
              <section className="kartu" style={{ marginTop: "1rem" }}>
                <h2>Rincian pembayaran</h2>

                <div className="tagihan">
                  <span>Premium {st.durasi_hari} hari</span>
                  <span>{rupiah(st.harga)}</span>
                </div>

                <div className="tagihan">
                  <span>Biaya administrasi</span>
                  <span>Rp0</span>
                </div>

                <div className="tagihan total">
                  <span>Total</span>
                  <span>{rupiah(st.harga)}</span>
                </div>

                <div className="pesan info" style={{ margin: "1rem 0 0" }}>
                  <Ikon n="info" />
                  <span>
                    Pembayaran diproses dengan aman melalui Midtrans.
                    Premium aktif otomatis setelah pembayaran berhasil dikonfirmasi.
                  </span>
                </div>
              </section>

              <section className="kartu" style={{ marginTop: "1rem" }}>
                <h2>Pembayaran Premium</h2>

                {umum && <Alert>{umum}</Alert>}

                <button
                  type="button"
                  className="btn primer penuh"
                  disabled={kirim}
                  onClick={bayar}
                >
                  {kirim ? "Menyiapkan pembayaran..." : "Bayar Sekarang"}
                </button>

                <p className="kecil" style={{ margin: ".8rem 0 0" }}>
                  Anda akan diarahkan ke halaman pembayaran Midtrans.
                  Selesaikan pembayaran dalam 15 menit. Tidak ada perpanjangan otomatis.
                </p>
              </section>
            </>
          )}

          {!aktif && (
            <section className="kartu" style={{ marginTop: "1rem" }}>
              <details>
                <summary style={{ cursor: "pointer", fontWeight: 700 }}>
                  Lihat Cara Simulasi Pembayaran
                </summary>

                <div style={{ marginTop: "1rem" }}>
                  <div className="pesan info">
                    <Ikon n="info" />
                    <span>
                      Pembayaran ini menggunakan Midtrans Sandbox untuk uji coba.
                      Tidak menggunakan uang sungguhan.
                    </span>
                  </div>

                  <h3>1. Pilih metode pembayaran</h3>
                  <p className="kecil">
                    Klik Bayar Sekarang, kemudian pilih metode pembayaran
                    yang tersedia pada halaman checkout Midtrans.
                  </p>

                  <h3>2. Ikuti simulator sesuai metode</h3>
                  <p><strong>Virtual Account / Transfer Bank</strong></p>
                  <ol className="kecil">
                    <li>Pilih bank yang sama dengan metode di checkout.</li>
                    <li>Salin nomor Virtual Account yang diberikan Midtrans.</li>
                    <li>Buka simulator bank yang sesuai.</li>
                    <li>Masukkan nomor Virtual Account dan ikuti petunjuk simulator.</li>
                  </ol>

                  <p><strong>QRIS</strong></p>
                  <ol className="kecil">
                    <li>Pilih QRIS pada halaman checkout.</li>
                    <li>Salin URL gambar QRIS yang diberikan Midtrans.</li>
                    <li>Buka QRIS Simulator.</li>
                    <li>Tempel URL gambar QRIS, lalu ikuti petunjuk simulasi.</li>
                  </ol>

                  <p className="kecil">
                    <a href="https://simulator.sandbox.midtrans.com/"
                       target="_blank" rel="noopener noreferrer">
                      Buka Midtrans Payment Simulator
                    </a>
                  </p>

                  <p className="kecil">
                    <a href="https://docs.midtrans.com/docs/testing-payment-on-sandbox"
                       target="_blank" rel="noopener noreferrer">
                      Lihat panduan resmi simulasi Midtrans
                    </a>
                  </p>

                  <h3>3. Periksa status Premium</h3>
                  <p className="kecil">
                    Setelah simulasi berhasil, kembali ke SISTANI.
                    Status pembayaran akan diperiksa secara otomatis.
                    Jika belum berubah, tunggu pemeriksaan berikutnya.
                  </p>
                </div>
              </details>
            </section>
          )}
          <div className="kepala-bagian">
            <h2>Riwayat pembayaran</h2>
          </div>

          {riwayat.length === 0 ? (
            <p className="kecil">Belum ada pembayaran.</p>
          ) : (
            <div className="kartu" style={{ padding: "0 1.25rem" }}>
              {riwayat.map((p) => {
                const [teksStatus, warna] = STATUS[p.status] || [p.status, "abu"];

                return (
                  <div className="siklus" key={p.id}>
                    <div className="atas">
                      <span className="kode">{waktuLengkap(p.dibuat_pada)}</span>
                      <span className={`lencana ${warna}`}>{teksStatus}</span>
                    </div>

                    <h3>{rupiah(p.nominal)}</h3>

                    <p className="kecil" style={{ margin: 0 }}>
                      {p.metode === "midtrans" ? "Midtrans" : p.metode}
                      {p.order_id ? ` · ${p.order_id}` : ""}
                    </p>

                    {p.midtrans_payment_type && (
                      <p className="kecil" style={{ margin: ".3rem 0 0" }}>
                        Metode pembayaran: {p.midtrans_payment_type}
                      </p>
                    )}

                    {p.catatan_admin && (
                      <p className="kecil" style={{ margin: ".4rem 0 0" }}>
                        {p.catatan_admin}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Portal>
  );
}
