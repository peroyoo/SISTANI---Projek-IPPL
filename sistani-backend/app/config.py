from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Semua pengaturan dibaca dari file .env (lihat .env.example)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/sistani"
    secret_key: str = "ganti-dengan-teks-acak-yang-panjang"
    access_token_expire_minutes: int = 60 * 24

    admin_nama: str = "Admin SISTANI"
    admin_email: str = "admin@sistani.id"
    admin_password: str = "ganti_password_admin_ini"

    harga_premium: int = 9000
    durasi_premium_hari: int = 30
    midtrans_server_key: str = ""
    midtrans_client_key: str = ""
    midtrans_signature_key: str = ""
    midtrans_is_production: bool = False

    cors_origins: str = "*"
    ambang_confidence: float = 0.6

    default_lat: float = -1.2379
    default_lon: float = 116.8529

    upload_dir: str = "uploads"
    maks_ukuran_foto_mb: int = 5

    # Kosong = semua 12 tanaman; hosting dapat membatasi tanaman foto.
    sistani_foto_tanaman: str = ""

    fonnte_token: str = ""
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    email_smtp_host: str = "smtp.gmail.com"
    email_smtp_port: int = 465
    email_smtp_user: str = ""
    email_smtp_password: str = ""
    email_from: str = ""
    brevo_api_key: str = ""

    otp_berlaku_menit: int = 5
    otp_jeda_detik: int = 60
    otp_maks_percobaan: int = 5
    otp_maks_per_jam: int = 5

@lru_cache
def get_settings() -> Settings:
    return Settings()
