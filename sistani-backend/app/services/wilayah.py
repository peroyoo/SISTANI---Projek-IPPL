"""Layanan data wilayah Indonesia untuk formulir kebun SISTANI."""
import logging
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import SequenceMatcher
from functools import lru_cache

import httpx

logger = logging.getLogger("sistani.wilayah")

BASE_URL = "https://www.emsifa.com/api-wilayah-indonesia/v2"
TIMEOUT = 20.0

_CACHE_DESA: dict[str, list[dict]] = {}
_KUNCI_CACHE = threading.Lock()


def _ambil_data(path: str) -> list[dict]:
    """Mengambil daftar data dari API wilayah."""
    url = f"{BASE_URL}/{path}"
    response = httpx.get(url, timeout=TIMEOUT)
    response.raise_for_status()
    data = response.json().get("data", [])

    if not isinstance(data, list):
        raise ValueError("Format data wilayah tidak sesuai.")

    return data


@lru_cache(maxsize=1)
def _semua_kota() -> tuple[dict, ...]:
    """Mengambil daftar kota/kabupaten dari seluruh provinsi satu kali."""
    provinsi = _ambil_data("provinces.json")
    hasil = []

    def ambil_kota(prov):
        return prov, _ambil_data(f"regencies/{prov['id']}.json")

    with ThreadPoolExecutor(max_workers=8) as pekerja:
        tugas = [pekerja.submit(ambil_kota, p) for p in provinsi]

        for tugas_selesai in as_completed(tugas):
            try:
                prov, daftar = tugas_selesai.result()
                for item in daftar:
                    if item.get("lat") is None or item.get("lng") is None:
                        continue

                    hasil.append({
                        "id": str(item["id"]),
                        "nama": item["name"],
                        "provinsi": prov["name"],
                        "latitude": float(item["lat"]),
                        "longitude": float(item["lng"]),
                    })
            except Exception as e:
                logger.warning("Gagal mengambil sebagian data kota: %s", e)

    if not hasil:
        raise RuntimeError("Data kota/kabupaten belum berhasil dimuat.")

    return tuple(hasil)


def _normalisasi(teks: str) -> str:
    teks = (teks or "").casefold().strip()

    for awalan in ("kabupaten ", "kab. ", "kota "):
        if teks.startswith(awalan):
            teks = teks[len(awalan):]

    return " ".join(teks.split())


def cari_kota(kata_kunci: str) -> list[dict]:
    """Mencari kota/kabupaten, termasuk jika ada sedikit salah ketik."""
    kata = _normalisasi(kata_kunci)

    if len(kata) < 2:
        return []

    semua = _semua_kota()
    cocok = []

    for kota in semua:
        nama = _normalisasi(kota["nama"])

        if kata in nama or nama in kata:
            skor = 1.0
        else:
            skor = SequenceMatcher(None, kata, nama).ratio()

        if skor >= 0.55:
            cocok.append((skor, kota))

    cocok.sort(key=lambda x: (-x[0], x[1]["nama"]))

    return [kota for _, kota in cocok[:10]]


def daftar_desa(kode_kota: str) -> list[dict]:
    """Mengambil desa/kelurahan dari seluruh kecamatan dalam satu kota."""
    kode = str(kode_kota).strip()

    if not kode:
        return []

    with _KUNCI_CACHE:
        if kode in _CACHE_DESA:
            return _CACHE_DESA[kode]

    kecamatan = _ambil_data(f"districts/{kode}.json")
    if not kecamatan:
        return []

    hasil = []

    def ambil_desa(kec):
        return kec, _ambil_data(f"villages/{kec['id']}.json")

    with ThreadPoolExecutor(max_workers=6) as pekerja:
        tugas = [pekerja.submit(ambil_desa, k) for k in kecamatan]

        for tugas_selesai in as_completed(tugas):
            try:
                kec, daftar = tugas_selesai.result()

                for item in daftar:
                    if item.get("lat") is None or item.get("lng") is None:
                        continue

                    hasil.append({
                        "id": str(item["id"]),
                        "nama": item["name"],
                        "kecamatan": kec["name"],
                        "latitude": float(item["lat"]),
                        "longitude": float(item["lng"]),
                    })
            except Exception as e:
                logger.warning("Gagal mengambil sebagian data desa: %s", e)

    hasil.sort(key=lambda x: (x["nama"].casefold(), x["kecamatan"].casefold()))

    with _KUNCI_CACHE:
        _CACHE_DESA[kode] = hasil

    return hasil