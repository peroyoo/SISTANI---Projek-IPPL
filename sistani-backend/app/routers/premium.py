
"""Premium: checkout Midtrans, sinkronisasi, dan aktivasi otomatis."""

import hashlib
import hmac
import uuid
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import SessionLocal, get_db
from app.deps import get_petani
from app.models import PembayaranPremium, User
from app.schemas import (
    MidtransCheckoutOut,
    PembayaranOut,
    StatusPremiumOut,
)
from app.services.midtrans import (
    ambil_status_transaksi,
    buat_transaksi_snap,
)
from app.waktu import ke_aware, sekarang

router = APIRouter(prefix="/premium", tags=["Premium"])


def _pembayaran_terakhir(
    db: Session, user: User
) -> PembayaranPremium | None:
    return db.scalar(
        select(PembayaranPremium)
        .where(PembayaranPremium.user_id == user.id)
        .order_by(PembayaranPremium.id.desc())
        .limit(1)
    )


def _terapkan_status_pembayaran(
    db: Session,
    pembayaran: PembayaranPremium,
    data: dict,
) -> None:
    """Memperbarui status pembayaran berdasarkan data Midtrans."""
    settings = get_settings()

    transaction_status = str(
        data.get("transaction_status") or ""
    ).lower()
    fraud_status = data.get("fraud_status")

    pembayaran.midtrans_transaction_id = (
        data.get("transaction_id")
        or pembayaran.midtrans_transaction_id
    )
    pembayaran.midtrans_transaction_status = transaction_status
    pembayaran.midtrans_payment_type = data.get("payment_type")
    pembayaran.midtrans_fraud_status = fraud_status

    berhasil = (
        transaction_status == "settlement"
        or (
            transaction_status == "capture"
            and fraud_status == "accept"
        )
    )

    gagal = transaction_status in (
        "deny",
        "cancel",
        "expire",
        "failure",
    )

    if berhasil and pembayaran.status == "menunggu":
        petani = db.get(User, pembayaran.user_id)

        if petani is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "Akun petani tidak ditemukan.",
            )

        mulai = max(
            sekarang(),
            ke_aware(petani.premium_sampai) or sekarang(),
        )

        petani.premium_sampai = mulai + timedelta(
            days=settings.durasi_premium_hari
        )

        pembayaran.status = "disetujui"
        pembayaran.catatan_admin = (
            "Pembayaran berhasil dikonfirmasi otomatis oleh Midtrans."
        )
        pembayaran.diproses_pada = sekarang()
        pembayaran.diproses_oleh = None

    elif gagal and pembayaran.status == "menunggu":
        pembayaran.status = "ditolak"
        pembayaran.catatan_admin = (
            "Pembayaran tidak berhasil atau kedaluwarsa."
        )
        pembayaran.diproses_pada = sekarang()


def periksa_pembayaran_otomatis():
    """Memeriksa seluruh pembayaran Midtrans yang masih menunggu."""
    db = SessionLocal()

    try:
        pembayaran_menunggu = db.scalars(
            select(PembayaranPremium).where(
                PembayaranPremium.status == "menunggu",
                PembayaranPremium.order_id.is_not(None),
            )
        ).all()

        for pembayaran in pembayaran_menunggu:
            try:
                data = ambil_status_transaksi(pembayaran.order_id)

                if not isinstance(data, dict):
                    continue

                if str(data.get("order_id") or "") != pembayaran.order_id:
                    continue

                try:
                    jumlah_dibayar = Decimal(
                        str(data.get("gross_amount") or "")
                    )
                except (InvalidOperation, ValueError):
                    continue

                if jumlah_dibayar != Decimal(pembayaran.nominal):
                    continue

                if data.get("currency") != "IDR":
                    continue

                transaction_id = data.get("transaction_id")

                if (
                    pembayaran.midtrans_transaction_id
                    and transaction_id
                    and pembayaran.midtrans_transaction_id != transaction_id
                ):
                    continue

                _terapkan_status_pembayaran(
                    db,
                    pembayaran,
                    data,
                )

                db.commit()

            except Exception:
                db.rollback()
                continue

    finally:
        db.close()


@router.get(
    "/status",
    response_model=StatusPremiumOut,
    summary="Mengecek status premium",
)
def status_premium(
    user: User = Depends(get_petani),
    db: Session = Depends(get_db),
):
    settings = get_settings()

    return StatusPremiumOut(
        premium_aktif=user.premium_aktif,
        premium_sampai=user.premium_sampai,
        harga=settings.harga_premium,
        durasi_hari=settings.durasi_premium_hari,
        pembayaran_terakhir=_pembayaran_terakhir(db, user),
    )


@router.post(
    "/checkout",
    response_model=MidtransCheckoutOut,
    status_code=status.HTTP_201_CREATED,
    summary="Membuat pembayaran Premium melalui Midtrans",
)
def checkout(
    user: User = Depends(get_petani),
    db: Session = Depends(get_db),
):
    settings = get_settings()

    if not settings.midtrans_server_key or not settings.midtrans_client_key:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Layanan pembayaran belum tersedia.",
        )

    if user.premium_aktif:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Premium Anda masih aktif. Anda tidak perlu membayar lagi.",
        )

    pembayaran_menunggu = db.scalar(
        select(PembayaranPremium).where(
            PembayaranPremium.user_id == user.id,
            PembayaranPremium.status == "menunggu",
        )
    )

    if pembayaran_menunggu:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Masih ada pembayaran yang menunggu. Silakan perbarui status pembayaran sebelumnya.",
        )

    order_id = f"SISTANI-{user.id}-{uuid.uuid4().hex[:20]}"
    nominal = settings.harga_premium

    try:
        transaksi = buat_transaksi_snap(
            order_id=order_id,
            nominal=nominal,
            nama=user.nama,
            email=user.email,
        )
    except Exception:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "Belum berhasil membuat pembayaran. Silakan coba kembali.",
        )

    token = transaksi.get("token")
    redirect_url = transaksi.get("redirect_url")

    if not token or not redirect_url:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            "Respons pembayaran belum lengkap.",
        )

    pembayaran = PembayaranPremium(
        user_id=user.id,
        nominal=nominal,
        metode="midtrans",
        nomor_referensi=order_id,
        order_id=order_id,
        status="menunggu",
    )

    try:
        db.add(pembayaran)
        db.commit()
        db.refresh(pembayaran)
    except Exception:
        db.rollback()
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "Pembayaran belum berhasil disimpan. Silakan coba kembali.",
        )

    return MidtransCheckoutOut(
        pembayaran_id=pembayaran.id,
        order_id=order_id,
        token=token,
        redirect_url=redirect_url,
    )


@router.post(
    "/sinkronisasi",
    summary="Memperbarui status pembayaran dari Midtrans",
)
def sinkronisasi_pembayaran(
    user: User = Depends(get_petani),
    db: Session = Depends(get_db),
):
    pembayaran_menunggu = db.scalars(
        select(PembayaranPremium).where(
            PembayaranPremium.user_id == user.id,
            PembayaranPremium.status == "menunggu",
            PembayaranPremium.order_id.is_not(None),
        )
    ).all()

    if not pembayaran_menunggu:
        return {
            "message": "Tidak ada pembayaran yang menunggu.",
            "jumlah_diperiksa": 0,
            "jumlah_diperbarui": 0,
        }

    jumlah_diperbarui = 0

    try:
        for pembayaran in pembayaran_menunggu:
            try:
                data = ambil_status_transaksi(pembayaran.order_id)
            except Exception:
                raise HTTPException(
                    status.HTTP_502_BAD_GATEWAY,
                    "Belum berhasil memeriksa pembayaran ke Midtrans. Silakan coba kembali.",
                )

            if not isinstance(data, dict):
                raise HTTPException(
                    status.HTTP_502_BAD_GATEWAY,
                    "Respons status pembayaran dari Midtrans tidak valid.",
                )

            if str(data.get("order_id") or "") != pembayaran.order_id:
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "Nomor transaksi dari Midtrans tidak sesuai.",
                )

            try:
                jumlah_dibayar = Decimal(
                    str(data.get("gross_amount") or "")
                )
            except (InvalidOperation, ValueError):
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "Nominal pembayaran dari Midtrans tidak valid.",
                )

            if jumlah_dibayar != Decimal(pembayaran.nominal):
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "Nominal pembayaran dari Midtrans tidak sesuai.",
                )

            if data.get("currency") != "IDR":
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "Mata uang pembayaran tidak sesuai.",
                )

            transaction_id = data.get("transaction_id")

            if (
                pembayaran.midtrans_transaction_id
                and transaction_id
                and pembayaran.midtrans_transaction_id != transaction_id
            ):
                raise HTTPException(
                    status.HTTP_400_BAD_REQUEST,
                    "ID transaksi pembayaran tidak sesuai.",
                )

            status_sebelumnya = pembayaran.status

            _terapkan_status_pembayaran(
                db,
                pembayaran,
                data,
            )

            if pembayaran.status != status_sebelumnya:
                jumlah_diperbarui += 1

        db.commit()

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise HTTPException(
            status.HTTP_500_INTERNAL_SERVER_ERROR,
            "Status pembayaran belum berhasil diperbarui.",
        )

    return {
        "message": "Pemeriksaan pembayaran selesai.",
        "jumlah_diperiksa": len(pembayaran_menunggu),
        "jumlah_diperbarui": jumlah_diperbarui,
    }


@router.post(
    "/notifikasi",
    summary="Menerima notifikasi pembayaran Midtrans",
)
async def notifikasi_midtrans(
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()

    if not settings.midtrans_signature_key:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            "Konfigurasi verifikasi pembayaran belum tersedia.",
        )

    try:
        data = await request.json()
    except Exception:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Format notifikasi tidak valid.",
        )

    if not isinstance(data, dict):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Format notifikasi tidak valid.",
        )

    order_id = str(data.get("order_id") or "")
    status_code = str(data.get("status_code") or "")
    gross_amount = str(data.get("gross_amount") or "")
    signature = str(data.get("signature_key") or "")

    if not all((order_id, status_code, gross_amount, signature)):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Data notifikasi tidak lengkap.",
        )

    bahan_signature = (
        order_id
        + status_code
        + gross_amount
        + settings.midtrans_signature_key
    )

    signature_valid = hashlib.sha512(
        bahan_signature.encode("utf-8")
    ).hexdigest()

    if not hmac.compare_digest(signature_valid, signature.lower()):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Tanda tangan notifikasi tidak valid.",
        )

    pembayaran = db.scalar(
        select(PembayaranPremium).where(
            PembayaranPremium.order_id == order_id
        )
    )

    if pembayaran is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Transaksi tidak ditemukan.",
        )

    try:
        jumlah_dibayar = Decimal(gross_amount)
    except InvalidOperation:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Nominal pembayaran tidak valid.",
        )

    if jumlah_dibayar != Decimal(pembayaran.nominal):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Nominal pembayaran tidak sesuai.",
        )

    currency = data.get("currency")
    if currency and currency != "IDR":
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Mata uang pembayaran tidak sesuai.",
        )

    _terapkan_status_pembayaran(
        db,
        pembayaran,
        data,
    )

    db.commit()

    return {
        "message": "Notifikasi pembayaran berhasil diproses."
    }


@router.get(
    "/riwayat",
    response_model=list[PembayaranOut],
    summary="Riwayat pembayaran Premium",
)
def riwayat(
    user: User = Depends(get_petani),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(PembayaranPremium)
        .where(PembayaranPremium.user_id == user.id)
        .order_by(PembayaranPremium.id.desc())
    ).all()
