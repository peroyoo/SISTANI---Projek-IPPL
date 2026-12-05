"""Mengirim kode OTP untuk akun SISTANI melalui Brevo."""

import logging

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

class GagalKirimEmail(Exception):
    pass


def kirim_otp_email(email: str, kode: str, tujuan: str = "daftar") -> None:
    settings = get_settings()

    if not settings.brevo_api_key:
        raise GagalKirimEmail("Pengaturan layanan email belum lengkap.")

    informasi = {
        "daftar": ("Kode OTP Pendaftaran SISTANI", "pendaftaran akun"),
        "email": ("Kode OTP Perubahan Email SISTANI", "perubahan email akun"),
        "password": ("Kode OTP Perubahan Password SISTANI", "perubahan password akun"),
        "reset": ("Kode OTP Lupa Password SISTANI", "pemulihan password akun"),
    }

    if tujuan not in informasi:
        raise GagalKirimEmail("Tujuan OTP tidak dikenal.")

    subjek, keperluan = informasi[tujuan]

    isi_pesan = f"""Halo!

Kode OTP untuk {keperluan} SISTANI kamu adalah:

{kode}

Kode ini berlaku selama {settings.otp_berlaku_menit} menit.
Jangan berikan kode ini kepada siapa pun.

Jika kamu tidak merasa melakukan permintaan ini, abaikan email ini.

Salam,
Tim SISTANI
"""

    data_email = {
        "sender": {
            "name": "SISTANI",
            "email": "sistani.official@gmail.com",
        },
        "to": [{"email": email}],
        "subject": subjek,
        "textContent": isi_pesan,
    }

    try:
        response = httpx.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "accept": "application/json",
                "api-key": settings.brevo_api_key,
                "content-type": "application/json",
            },
            json=data_email,
            timeout=20,
        )
        response.raise_for_status()

    except httpx.HTTPError as error:
        logger.exception(
            "Gagal mengirim OTP melalui Brevo. Jenis error: %s",
            type(error).__name__,
        )
        raise GagalKirimEmail(
            "Email OTP gagal dikirim. Periksa konfigurasi layanan email."
        ) from error
