
"""Layanan integrasi pembayaran Midtrans Snap dan Core API."""

import midtransclient

from app.config import get_settings


def buat_transaksi_snap(
    order_id: str,
    nominal: int,
    nama: str,
    email: str | None = None,
):
    """Membuat transaksi Snap dan mengembalikan token serta URL pembayaran."""
    settings = get_settings()

    if not settings.midtrans_server_key or not settings.midtrans_client_key:
        raise ValueError("Konfigurasi pembayaran Midtrans belum lengkap.")

    snap = midtransclient.Snap(
        is_production=settings.midtrans_is_production,
        server_key=settings.midtrans_server_key,
        client_key=settings.midtrans_client_key,
    )

    parameter = {
        "transaction_details": {
            "order_id": order_id,
            "gross_amount": nominal,
        },
        "item_details": [
            {
                "id": "SISTANI-PREMIUM",
                "price": nominal,
                "quantity": 1,
                "name": "SISTANI Premium 30 Hari",
            }
        ],
        "customer_details": {
            "first_name": nama,
            "email": email or "",
        },
        "credit_card": {
            "secure": True,
        },
    }

    return snap.create_transaction(parameter)


def ambil_status_transaksi(order_id: str):
    """Mengambil status transaksi langsung dari Midtrans Core API."""
    settings = get_settings()

    if not settings.midtrans_server_key:
        raise ValueError("Server Key Midtrans belum tersedia.")

    core_api = midtransclient.CoreApi(
        is_production=settings.midtrans_is_production,
        server_key=settings.midtrans_server_key,
    )

    return core_api.transactions.status(order_id)
