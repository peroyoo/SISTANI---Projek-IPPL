"""Mengirim kode OTP untuk akun SISTANI."""

import smtplib
import logging
import ssl
from email.message import EmailMessage

from app.config import get_settings
logger = logging.getLogger(__name__)

class GagalKirimEmail(Exception):
    pass


def kirim_otp_email(email: str, kode: str, tujuan: str = "daftar") -> None:
    settings = get_settings()

    if not settings.email_smtp_user or not settings.email_smtp_password:
        raise GagalKirimEmail("Pengaturan email SMTP belum lengkap.")

    informasi = {
        "daftar": ("Kode OTP Pendaftaran SISTANI", "pendaftaran akun"),
        "email": ("Kode OTP Perubahan Email SISTANI", "perubahan email akun"),
        "password": ("Kode OTP Perubahan Password SISTANI", "perubahan password akun"),
        "reset": ("Kode OTP Lupa Password SISTANI", "pemulihan password akun"),
    }

    if tujuan not in informasi:
        raise GagalKirimEmail("Tujuan OTP tidak dikenal.")

    subjek, keperluan = informasi[tujuan]

    pesan = EmailMessage()
    pesan["Subject"] = subjek
    pesan["From"] = settings.email_from or settings.email_smtp_user
    pesan["To"] = email
    pesan.set_content(
        f"""Halo!

Kode OTP untuk {keperluan} SISTANI kamu adalah:

{kode}

Kode ini berlaku selama {settings.otp_berlaku_menit} menit.
Jangan berikan kode ini kepada siapa pun.

Jika kamu tidak merasa melakukan permintaan ini, abaikan email ini.

Salam,
Tim SISTANI
"""
    )

    try:
        konteks = ssl.create_default_context()

        with smtplib.SMTP_SSL(
            settings.email_smtp_host,
            settings.email_smtp_port,
            context=konteks,
            timeout=20,
        ) as server:
            server.login(
                settings.email_smtp_user,
                settings.email_smtp_password,
            )
            server.send_message(pesan)

    except Exception as error:
        logger.exception(
            "Gagal mengirim OTP melalui SMTP. Jenis error: %s",
            type(error).__name__,
        )
        raise GagalKirimEmail(
            "Email OTP gagal dikirim. Periksa konfigurasi SMTP."
        ) from error
