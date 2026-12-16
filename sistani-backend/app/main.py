"""Titik masuk aplikasi SISTANI. Jalankan:  uvicorn app.main:app --reload"""
import logging
logger = logging.getLogger(__name__)

import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.database import Base, engine
from app import models  # noqa: F401  (memastikan semua tabel terdaftar)
from app.config import get_settings
from app.konstanta import SAYUR, TANAH, daftar_sayur_cnn_foto
from app.routers import admin, auth, kebun, kerusakan, prediksi, premium
from app.routers.premium import periksa_pembayaran_otomatis

settings = get_settings()



@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    async def tugas_periksa_pembayaran():
        while True:
            try:
                await asyncio.to_thread(periksa_pembayaran_otomatis)
            except Exception:
                logger.exception("Gagal memeriksa pembayaran otomatis.")

            await asyncio.sleep(60)

    tugas = asyncio.create_task(tugas_periksa_pembayaran())

    try:
        yield
    finally:
        tugas.cancel()
        try:
            await tugas
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="SISTANI API",
    description="Sistem Informasi Pertanian Cerdas: prediksi waktu panen dan diagnosis kerusakan tanaman sayur.",
    version="1.0.0",
    lifespan=lifespan,
)


app.mount(
    "/uploads/profil",
    StaticFiles(directory=f"{settings.upload_dir}/profil", check_dir=False),
    name="foto-profil",
)
origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=False,  # token dikirim lewat header Authorization, bukan cookie
    allow_methods=["*"],
    allow_headers=["*"],
)

for r in (auth.router, kebun.router, prediksi.router, kerusakan.router, premium.router, admin.router):
    app.include_router(r)


@app.get("/", tags=["Umum"], summary="Cek server hidup")
def beranda():
    return {"aplikasi": "SISTANI API", "status": "berjalan", "dokumentasi": "/docs"}


@app.get("/referensi", tags=["Umum"], summary="Pilihan jenis sayur dan tanah untuk dropdown di frontend")
def referensi():
    return {
        "jenis_sayur": [
            {"kode": k, "nama": v["nama"]}
            for k, v in SAYUR.items()
        ],
        "jenis_tanah": [
            {"kode": k, "nama": v}
            for k, v in TANAH.items()
        ],
        "jenis_tanaman_diagnosis": [
            {"kode": k, "nama": v["nama"]}
            for k, v in daftar_sayur_cnn_foto().items()
        ],
    }


