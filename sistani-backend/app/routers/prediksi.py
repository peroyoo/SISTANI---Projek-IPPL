"""Prediksi waktu panen (gratis untuk semua petani)."""
from fastapi import APIRouter, Depends, HTTPException, status
from zoneinfo import ZoneInfo
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_petani
from app.models import Prediksi, User
from app.routers.kebun import ambil_kebun_milik
from app.schemas import PrediksiOut
from app.services import panen
from app.waktu import sekarang

router = APIRouter(prefix="/kebun", tags=["Prediksi Panen"])



@router.post("/{kebun_id}/prediksi", response_model=PrediksiOut, status_code=201,
             summary="Menghitung dan memperbarui perkiraan panen kebun")
def hitung_prediksi(kebun_id: int, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    kebun = ambil_kebun_milik(db, user, kebun_id)

    daftar_prediksi = db.scalars(
        select(Prediksi)
        .where(Prediksi.kebun_id == kebun.id)
        .order_by(Prediksi.id.desc())
    ).all()

    if daftar_prediksi and daftar_prediksi[0].konfirmasi_akhir:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Perkiraan panen sudah dikonfirmasi sebagai catatan akhir.",
        )

    hasil = panen.hitung(
        kebun.jenis_sayur,
        kebun.jenis_tanah,
        kebun.tanggal_tanam,
        kebun.latitude,
        kebun.longitude,
    )
    hasil.pop("cuaca_hari_ini")

    if not daftar_prediksi:
        prediksi = Prediksi(kebun_id=kebun.id, **hasil)
        db.add(prediksi)
    else:
        prediksi = daftar_prediksi[0]

        for kolom, nilai in hasil.items():
            setattr(prediksi, kolom, nilai)

        prediksi.tanggal_hitung = sekarang()

        for duplikat in daftar_prediksi[1:]:
            db.delete(duplikat)

    db.commit()
    db.refresh(prediksi)
    return prediksi



@router.get("/{kebun_id}/prediksi", response_model=list[PrediksiOut],
            summary="Riwayat prediksi sebuah kebun")
def riwayat_prediksi(kebun_id: int, user: User = Depends(get_petani), db: Session = Depends(get_db)):
    kebun = ambil_kebun_milik(db, user, kebun_id)
    return db.scalars(
        select(Prediksi)
        .where(Prediksi.kebun_id == kebun.id)
        .order_by(Prediksi.id.desc())
        .limit(30)
    ).all()


@router.post(
    "/{kebun_id}/prediksi/konfirmasi-terakhir",
    response_model=PrediksiOut,
    summary="Mengonfirmasi perkiraan panen terakhir sebagai catatan akhir",
)
def konfirmasi_prediksi_terakhir(
    kebun_id: int,
    user: User = Depends(get_petani),
    db: Session = Depends(get_db),
):
    kebun = ambil_kebun_milik(db, user, kebun_id)

    prediksi = db.scalar(
        select(Prediksi)
        .where(Prediksi.kebun_id == kebun.id)
        .order_by(Prediksi.id.desc())
    )

    if prediksi is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Belum ada perkiraan panen yang tersimpan.",
        )

    if prediksi.tanggal_panen >= sekarang().astimezone(
        ZoneInfo("Asia/Makassar")
    ).date():
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Perkiraan panen belum melewati tanggal panen.",
        )

    if not prediksi.konfirmasi_akhir:
        prediksi.konfirmasi_akhir = True
        db.commit()
        db.refresh(prediksi)

    return prediksi
