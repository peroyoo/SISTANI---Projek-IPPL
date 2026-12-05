"""Layanan pengiriman OTP melalui WhatsApp menggunakan Fonnte."""

import httpx

from app.config import get_settings


URL_FONNTE = "https://api.fonnte.com/send"


class GagalKirim(Exception):
    """Error ketika OTP gagal dikirim melalui Fonnte."""


def _teks(kode: str, berlaku_menit: int) -> str:
    """Membuat isi pesan WhatsApp berisi kode OTP."""
    return (
        f"Kode OTP SISTANI Anda adalah: {kode}\n\n"
        f"Kode berlaku selama {berlaku_menit} menit. "
        "Jangan berikan kode ini kepada siapa pun."
    )


def kirim_otp(nomor: str, kode: str) -> None:
    """Mengirim kode OTP ke nomor WhatsApp melalui Fonnte."""
    settings = get_settings()

    if not settings.fonnte_token:
        raise GagalKirim("Token Fonnte belum dikonfigurasi.")

    try:
        respons = httpx.post(
            URL_FONNTE,
            headers={
                "Authorization": settings.fonnte_token,
            },
            data={
                "target": nomor,
                "message": _teks(
                    kode,
                    settings.otp_berlaku_menit,
                ),
                "countryCode": "62",
            },
            timeout=15,
        )

        respons.raise_for_status()
        hasil = respons.json()
        print("RESPONS FONNTE:", hasil)
        
        if not hasil.get("status"):
            raise GagalKirim(
                hasil.get("reason", "OTP gagal dikirim melalui Fonnte.")
            )

    except httpx.HTTPError as error:
        raise GagalKirim(
            "Tidak dapat terhubung ke layanan Fonnte."
        ) from error