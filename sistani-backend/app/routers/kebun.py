
"""Data kebun: menambah, melihat, mengubah, menghapus, dan ringkasan kebun (UC petani)."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_petani
from app.konstanta import SAYUR, TANAH
from app.models import Kebun, LaporanKerusakan, Prediksi, User
from app.schemas import CuacaHariIniOut, KebunIn, KebunOut, KebunUbahIn, PesanOut, RingkasanKebunOut
from app.services import cuaca, panen, wilayah

router = APIRouter(prefix="/kebun", tags=["Data Kebun"])


@router.get("/lokasi/cari", summary="Mencari lokasi kebun")
def cari_lokasi_kebun(
    desa: str = Query(default="", max_length=100),
    kota: str = Query(min_length=2, max_length=100),
    user: User = Depends(get_petani),
):
    """Endpoint lama, tetap dipertahankan agar tidak mengganggu pemanggil sebelumnya."""
    return cuaca.cari_lokasi(desa, kota)


@router.get("/wilayah/kota", summary="Mencari kota atau kabupaten")
def cari_kota_wilayah(
    q: str = Query(min_length=2, max_length=100),
    user: User = Depends(get_petani),
):
    """Mencari kota/kabupaten berdasarkan kata yang diketik."""
    try:
        return wilayah.cari_kota(q)
    except Exception:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Daftar kota/kabupaten belum berhasil dimuat. Coba lagi."
        )


@router.get("/wilayah/kota/{kode_kota}/desa", summary="Melihat desa atau kelurahan dalam kota")
def daftar_desa_wilayah(
    kode_kota: str,
    user: User = Depends(get_petani),
):
    """Mengambil daftar desa/kelurahan berdasarkan kota/kabupaten terpilih."""
    try:
        return wilayah.daftar_desa(kode_kota)
    except Exception:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Daftar desa/kelurahan belum berhasil dimuat. Coba lagi."
        )


def ambil_kebun_milik(db: Session, user: User, kebun_id: int) -> Kebun:
    """Ambil kebun milik petani yang login; 404 jika tidak ada atau milik orang lain."""
    kebun = db.scalar(select(Kebun).where(Kebun.id == kebun_id, Kebun.user_id == user.id))
    if kebun is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Kebun tidak ditemukan.")
    return kebun


def _tentukan_koordinat(lokasi: str, lat: float | None, lon: float | None) -> tuple[float, float]:
    """Memastikan koordinat lokasi sudah tersedia."""
    if lat is None or lon is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Pilih kota/kabupaten dari daftar terlebih dahulu."
        )
    return lat, lon


@router.post("", response_model=KebunOut, status_code=status.HTTP_201_CREATED, summary="Menambahkan data kebun")
def tambah_kebun(data: KebunIn, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    lat, lon = _tentukan_koordinat(data.lokasi, data.latitude, data.longitude)
    kebun = Kebun(
        user_id=user.id,
        nama_kebun=data.nama_kebun.strip(),
        jenis_sayur=data.jenis_sayur,
        tanggal_tanam=data.tanggal_tanam,
        jenis_tanah=data.jenis_tanah,
        lokasi=data.lokasi.strip(),
        latitude=lat,
        longitude=lon,
    )
    db.add(kebun)
    db.commit()
    db.refresh(kebun)
    return kebun


@router.get("", response_model=list[KebunOut], summary="Melihat daftar kebun")
def daftar_kebun(user: User = Depends(get_petani), db: Session = Depends(get_db)):
    return db.scalars(select(Kebun).where(Kebun.user_id == user.id).order_by(Kebun.id.desc())).all()


@router.get("/{kebun_id}", response_model=KebunOut, summary="Melihat satu kebun")
def detail_kebun(kebun_id: int, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    return ambil_kebun_milik(db, user, kebun_id)


@router.put("/{kebun_id}", response_model=KebunOut, summary="Mengubah data kebun")
def ubah_kebun(kebun_id: int, data: KebunUbahIn, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    kebun = ambil_kebun_milik(db, user, kebun_id)
    lokasi_lama = kebun.lokasi

    # Simpan data lama yang memengaruhi prediksi panen.
    data_prediksi_lama = (
        kebun.jenis_sayur,
        kebun.jenis_tanah,
        kebun.tanggal_tanam,
        kebun.latitude,
        kebun.longitude,
    )

    perubahan = data.model_dump(exclude_unset=True, exclude={"latitude", "longitude"})
    for kolom, nilai in perubahan.items():
        if nilai is not None:
            setattr(kebun, kolom, nilai.strip() if isinstance(nilai, str) else nilai)

    ada_latitude = data.latitude is not None
    ada_longitude = data.longitude is not None

    if ada_latitude != ada_longitude:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Koordinat lokasi belum lengkap."
        )

    if ada_latitude and ada_longitude:
        kebun.latitude = data.latitude
        kebun.longitude = data.longitude
    elif data.lokasi is not None and kebun.lokasi != lokasi_lama:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Pilih kota/kabupaten dari daftar terlebih dahulu."
        )

    # Reset konfirmasi hanya jika data yang memengaruhi prediksi berubah.
    data_prediksi_baru = (
        kebun.jenis_sayur,
        kebun.jenis_tanah,
        kebun.tanggal_tanam,
        kebun.latitude,
        kebun.longitude,
    )

    if data_prediksi_baru != data_prediksi_lama:
        daftar_prediksi = db.scalars(
            select(Prediksi).where(Prediksi.kebun_id == kebun.id)
        ).all()

        for prediksi in daftar_prediksi:
            prediksi.konfirmasi_akhir = False

    db.commit()
    db.refresh(kebun)
    return kebun


@router.delete("/{kebun_id}", response_model=PesanOut, summary="Menghapus data kebun")
def hapus_kebun(kebun_id: int, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    kebun = ambil_kebun_milik(db, user, kebun_id)
    # Riwayat diagnosis tetap disimpan (untuk laporan admin), hanya dilepas dari kebun ini
    db.execute(update(LaporanKerusakan).where(LaporanKerusakan.kebun_id == kebun.id).values(kebun_id=None))
    db.delete(kebun)  # prediksi ikut terhapus
    db.commit()
    return PesanOut(pesan="Kebun berhasil dihapus.")


@router.get("/{kebun_id}/ringkasan", response_model=RingkasanKebunOut,
            summary="Ringkasan kebun untuk dashboard (umur, cuaca hari ini, estimasi panen)")
def ringkasan_kebun(kebun_id: int, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    kebun = ambil_kebun_milik(db, user, kebun_id)
    hasil = panen.hitung(kebun.jenis_sayur, kebun.jenis_tanah, kebun.tanggal_tanam, kebun.latitude, kebun.longitude)
    return RingkasanKebunOut(
        kebun=KebunOut.model_validate(kebun),
        nama_sayur=SAYUR[kebun.jenis_sayur]["nama"],
        nama_tanah=TANAH[kebun.jenis_tanah],
        umur_hari=max(0, (date.today() - kebun.tanggal_tanam).days),
        cuaca_hari_ini=CuacaHariIniOut(**hasil["cuaca_hari_ini"]),
        prediksi=hasil,
    )
