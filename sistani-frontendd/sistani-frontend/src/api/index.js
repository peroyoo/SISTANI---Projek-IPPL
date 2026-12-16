import { minta } from "./client.js";

// Seluruh endpoint mengikuti app/routers/*.py di backend.


export const auth = {
  // Pendaftaran petani
  otpMinta: (email, nama, password) =>
    minta("/auth/otp/minta", {
      method: "POST",
      body: { email, tujuan: "daftar", nama, password },
      auth: false,
    }),

  otpVerifikasi: (email, kode) =>
    minta("/auth/otp/verifikasi", {
      method: "POST",
      body: { email, tujuan: "daftar", kode },
      auth: false,
    }),

  // Login
  masukPetani: (email, password) =>
    minta("/auth/login-petani", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),

  masuk: (email, password) =>
    minta("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),

  // Profil
  ubahProfil: (nama) =>
    minta("/auth/profil", {
      method: "PUT",
      body: { nama },
    }),

  otpEmailMinta: (nama, email) =>
    minta("/auth/otp/profil-email/minta", {
      method: "POST",
      body: { nama, email },
    }),

  otpEmailVerifikasi: (email, kode) =>
    minta("/auth/otp/profil-email/verifikasi", {
      method: "POST",
      body: { email, kode },
    }),

  // Lupa password
  lupaPasswordMinta: (email) =>
    minta("/auth/lupa-password/minta", {
      method: "POST",
      body: { email },
      auth: false,
    }),

  lupaPasswordVerifikasi: (email, kode, password_baru) =>
    minta("/auth/lupa-password/verifikasi", {
      method: "POST",
      body: { email, kode, password_baru },
      auth: false,
    }),
  // Kata sandi

  otpPasswordMinta: (password_lama) =>
    minta("/auth/otp/ubah-password/minta", {
      method: "POST",
      body: { password_lama },
    }),

  otpPasswordCek: (kode) =>
    minta("/auth/otp/ubah-password/cek", {
      method: "POST",
      body: { kode },
    }),

  otpPasswordVerifikasi: (password_baru, kode) =>
    minta("/auth/otp/ubah-password/verifikasi", {
      method: "POST",
      body: { password_baru, kode },
    }),


  // Foto profil dan data akun
  fotoProfil: (file) => {
    const form = new FormData();
    form.append("file", file);
    return minta("/auth/foto-profil", { method: "POST", form });
  },
  hapusFotoProfil: () => minta("/auth/foto-profil", { method: "DELETE" }),


  saya: () => minta("/auth/me"),
};

export const referensi = () => minta("/referensi", { auth: false });

export const kebun = {
  cariKota: (q) =>
    minta(`/kebun/wilayah/kota?${new URLSearchParams({ q })}`),

  daftarDesa: (kodeKota) =>
    minta(`/kebun/wilayah/kota/${encodeURIComponent(kodeKota)}/desa`),
  cariLokasi: (desa, kota) =>
    minta(`/kebun/lokasi/cari?${new URLSearchParams({ desa, kota })}`),
  daftar: () => minta("/kebun"),
  detail: (id) => minta(`/kebun/${id}`),
  tambah: (d) => minta("/kebun", { method: "POST", body: d }),
  ubah: (id, d) => minta(`/kebun/${id}`, { method: "PUT", body: d }),
  hapus: (id) => minta(`/kebun/${id}`, { method: "DELETE" }),
  ringkasan: (id) => minta(`/kebun/${id}/ringkasan`),
  hitungPrediksi: (id) => minta(`/kebun/${id}/prediksi`, { method: "POST" }),
  riwayatPrediksi: (id) => minta(`/kebun/${id}/prediksi`),
  konfirmasiPanenTerakhir: (id, data) =>
  minta(`/kebun/${id}/prediksi/konfirmasi-terakhir`, {
    method: "POST",
    body: data,
  }),
};

export const kerusakan = {
  teks: (gejala, kebun_id) =>
    minta("/kerusakan/teks", { method: "POST", body: { gejala, kebun_id: kebun_id || null } }),
  foto: (file, jenis_tanaman, kebun_id) => {
    const form = new FormData();
    form.append("file", file);
    form.append("jenis_tanaman", jenis_tanaman);
    if (kebun_id) form.append("kebun_id", String(kebun_id));
    return minta("/kerusakan/foto", { method: "POST", form });
  },
  riwayat: () => minta("/kerusakan/riwayat"),
  detail: (id) => minta(`/kerusakan/${id}`),
};

export const premium = {
  status: () => minta("/premium/status"),
  checkout: () => minta("/premium/checkout", { method: "POST" }),
  riwayat: () => minta("/premium/riwayat"),
  sinkronisasi: () => minta("/premium/sinkronisasi", { method: "POST" }),
};

export const admin = {
  laporan: () => minta("/admin/laporan"),
  petani: (params) => minta("/admin/petani", { params }),
  ubahStatusPetani: (id, aktif) => minta(`/admin/petani/${id}/status`, { method: "PATCH", body: { aktif } }),
  pembayaran: (status) => minta("/admin/pembayaran", { params: { status } }),
  setujui: (id, catatan) => minta(`/admin/pembayaran/${id}/setujui`, { method: "POST", body: { catatan: catatan || null } }),
  tolak: (id, catatan) => minta(`/admin/pembayaran/${id}/tolak`, { method: "POST", body: { catatan: catatan || null } }),
};









