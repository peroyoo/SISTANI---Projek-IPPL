
from sqlalchemy import text
from app.database import engine


perintah = [
    """
    ALTER TABLE pembayaran_premium
    ADD COLUMN IF NOT EXISTS order_id VARCHAR(100)
    """,
    """
    ALTER TABLE pembayaran_premium
    ADD COLUMN IF NOT EXISTS midtrans_transaction_id VARCHAR(100)
    """,
    """
    ALTER TABLE pembayaran_premium
    ADD COLUMN IF NOT EXISTS midtrans_transaction_status VARCHAR(30)
    """,
    """
    ALTER TABLE pembayaran_premium
    ADD COLUMN IF NOT EXISTS midtrans_payment_type VARCHAR(30)
    """,
    """
    ALTER TABLE pembayaran_premium
    ADD COLUMN IF NOT EXISTS midtrans_fraud_status VARCHAR(30)
    """,
    """
    CREATE UNIQUE INDEX IF NOT EXISTS ix_pembayaran_premium_order_id
    ON pembayaran_premium (order_id)
    """
]


with engine.begin() as koneksi:
    for sql in perintah:
        koneksi.execute(text(sql))


print("Migrasi Midtrans berhasil.")
