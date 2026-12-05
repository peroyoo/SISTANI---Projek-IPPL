import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { auth, premium as apiPremium } from "../api/index.js";
import {
  ambilSesi,
  hapusSesi,
  pasangPenangani401,
  simpanSesi,
} from "../api/client.js";

const Ctx = createContext(null);

export const useAuth = () => useContext(Ctx);

function cekIngatSaya() {
  try {
    return localStorage.getItem("sistani.sesi") !== null;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [sesi, setSesi] = useState(ambilSesi());
  const [pesan, setPesan] = useState("");
  const [premium, setPremium] = useState(null);

  const keluar = useCallback(() => {
    hapusSesi();
    setSesi(null);
    setPremium(null);
    window.location.hash = "/masuk";
  }, []);

  useEffect(() => {
    pasangPenangani401(() => {
      hapusSesi();
      setSesi(null);
      setPremium(null);
      setPesan("Sesi Anda berakhir. Silakan masuk lagi.");
      window.location.hash = "/masuk";
    });
  }, []);

  const muatPremium = useCallback(async () => {
    try {
      const d = await apiPremium.status();
      setPremium(d);
      return d;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (sesi?.role === "petani") {
      muatPremium();
    } else {
      setPremium(null);
    }
  }, [sesi?.token, sesi?.role, muatPremium]);

  // Memuat data profil terbaru dari backend setelah login atau halaman dibuka.
  useEffect(() => {
    if (!sesi?.token) return;

    let aktif = true;

    auth.saya()
      .then((data) => {
        if (!aktif) return;

        setSesi((sebelumnya) => {
          if (!sebelumnya) return sebelumnya;

          const terbaru = { ...sebelumnya, ...data };
          simpanSesi(terbaru, cekIngatSaya());
          return terbaru;
        });
      })
      .catch(() => {});

    return () => {
      aktif = false;
    };
  }, [sesi?.token]);

  // Menyimpan sesi dari token backend.
  const simpanDariToken = (d, ingat = true) => {
    const s = {
      token: d.access_token,
      role: d.role,
      nama: d.nama,
    };

    simpanSesi(s, ingat);
    setSesi(s);
    setPesan("");

    return s;
  };

  const masuk = async (email, password, ingat) => {
    const d = await auth.masuk(email, password);
    return simpanDariToken(d, ingat);
  };

  const masukPetani = async (email, password, ingat) => {
    const d = await auth.masukPetani(email, password);
    return simpanDariToken(d, ingat);
  };

  const verifikasiOtp = async (email, kode, ingat = true) => {
    const d = await auth.otpVerifikasi(email, kode);
    return simpanDariToken(d, ingat);
  };

  // Memperbarui data sesi tanpa menghapus token login.
  const perbaruiSesi = (data) => {
    if (!sesi) return;

    const terbaru = { ...sesi, ...data };
    simpanSesi(terbaru, cekIngatSaya());
    setSesi(terbaru);
  };

  const ubahNama = (nama) => {
    perbaruiSesi({ nama });
  };

  return (
    <Ctx.Provider
      value={{
        sesi,
        pesan,
        premium,
        muatPremium,
        masuk,
        masukPetani,
        verifikasiOtp,
        keluar,
        ubahNama,
        perbaruiSesi,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
