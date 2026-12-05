"""Fungsi untuk membuat dan memvalidasi kode OTP WhatsApp."""

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta

from app.config import get_settings
from app.waktu import sekarang


def normalisasi_nomor(nomor: str) -> str:
    """Mengubah nomor Indonesia menjadi format 62xxxxxxxxxx."""
    nomor = re.sub(r"[\s\-().]", "", nomor.strip())

    if nomor.startswith("+"):
        nomor = nomor[1:]

    if nomor.startswith("08"):
        nomor = "62" + nomor[1:]
    elif nomor.startswith("8"):
        nomor = "62" + nomor

    if not re.fullmatch(r"^628\d{8,12}$", nomor):
        raise ValueError("Nomor WhatsApp tidak valid.")

    return nomor


def buat_kode() -> str:
    """Membuat kode OTP acak sebanyak 6 digit."""
    return f"{secrets.randbelow(1_000_000):06d}"


def hash_kode(nomor: str, tujuan: str, kode: str) -> str:
    """Menghasilkan hash OTP menggunakan HMAC-SHA256."""
    secret = get_settings().secret_key.encode("utf-8")
    pesan = f"{nomor}:{tujuan}:{kode}".encode("utf-8")
    return hmac.new(secret, pesan, hashlib.sha256).hexdigest()


def kode_cocok(nomor: str, tujuan: str, kode: str, kode_hash: str) -> bool:
    """Memeriksa apakah kode OTP cocok dengan hash tersimpan."""
    hash_masuk = hash_kode(nomor, tujuan, kode)
    return hmac.compare_digest(hash_masuk, kode_hash)


def batas_kedaluwarsa(waktu: datetime | None = None) -> datetime:
    """Menghitung waktu kedaluwarsa OTP."""
    if waktu is None:
        waktu = sekarang()
    return waktu + timedelta(minutes=get_settings().otp_berlaku_menit)


def samarkan(nomor: str) -> str:
    """Menyamarkan sebagian nomor WhatsApp."""
    if len(nomor) < 8:
        return nomor
    return nomor[:5] + "*" * (len(nomor) - 8) + nomor[-3:]

def normalisasi_email(email: str) -> str:
    """Membersihkan format email."""
    return email.strip().lower()


def samarkan_email(email: str) -> str:
    """Menyamarkan sebagian alamat email."""
    bagian = email.split("@")

    if len(bagian) != 2:
        return email

    nama, domain = bagian

    if len(nama) <= 2:
        nama_samar = nama[0] + "*"
    else:
        nama_samar = nama[:2] + "*" * min(len(nama) - 2, 5)

    return f"{nama_samar}@{domain}"