"""Layanan cuaca eksternal (Open-Meteo, gratis tanpa API key).

Petani tidak mengisi cuaca. Sistem mengambilnya otomatis berdasarkan koordinat kebun.
Jika layanan tidak bisa dihubungi, fungsi mengembalikan None dan pemanggil memakai
nilai cadangan (alur "API gagal" di activity diagram).
"""
import logging
import time

import httpx

logger = logging.getLogger("sistani.cuaca")

URL_GEOCODING = "https://geocoding-api.open-meteo.com/v1/search"
URL_FORECAST = "https://api.open-meteo.com/v1/forecast"
TIMEOUT = 8.0


def cari_koordinat(nama_lokasi: str) -> tuple[float, float] | None:
    """Ubah nama lokasi (mis. 'Sepinggan, Balikpapan') menjadi (latitude, longitude)."""
    try:
        r = httpx.get(
            URL_GEOCODING,
            params={"name": nama_lokasi, "count": 1, "language": "id", "format": "json"},
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        hasil = r.json().get("results") or []
        if hasil:
            return float(hasil[0]["latitude"]), float(hasil[0]["longitude"])
    except Exception as e:  # jaringan putus, timeout, format berubah, dst.
        logger.warning("Geocoding gagal untuk %r: %s", nama_lokasi, e)
    return None


def _rata(daftar: list) -> float | None:
    nilai = [x for x in daftar if x is not None]
    return sum(nilai) / len(nilai) if nilai else None


def ambil_cuaca(lat: float, lon: float, hari_lalu: int = 14) -> dict | None:
    """Ambil rata-rata cuaca harian dari `hari_lalu` hari terakhir sampai 16 hari ke depan,
    ditambah kondisi hari ini. Mengembalikan None jika gagal."""
    hari_lalu = max(0, min(int(hari_lalu), 92))  # batas Open-Meteo
    try:
        r = httpx.get(
            URL_FORECAST,
            params={
                "latitude": lat,
                "longitude": lon,
                "daily": "temperature_2m_mean,precipitation_sum,relative_humidity_2m_mean",
                "past_days": hari_lalu,
                "forecast_days": 16,
                "timezone": "auto",
            },
            timeout=TIMEOUT,
        )
        r.raise_for_status()
        harian = r.json()["daily"]
        suhu = harian["temperature_2m_mean"]
        hujan = harian["precipitation_sum"]
        lembap = harian["relative_humidity_2m_mean"]

        suhu_rata, hujan_rata, lembap_rata = _rata(suhu), _rata(hujan), _rata(lembap)
        if suhu_rata is None or hujan_rata is None or lembap_rata is None:
            return None

        idx_hari_ini = hari_lalu  # urutan data: hari lalu dulu, lalu hari ini, lalu ramalan
        return {
            "suhu_rata": round(suhu_rata, 2),
            "curah_hujan_rata": round(hujan_rata, 2),
            "kelembapan_rata": round(lembap_rata, 2),
            "hari_ini": {
                "suhu": suhu[idx_hari_ini] if idx_hari_ini < len(suhu) else None,
                "curah_hujan_mm": hujan[idx_hari_ini] if idx_hari_ini < len(hujan) else None,
                "kelembapan": lembap[idx_hari_ini] if idx_hari_ini < len(lembap) else None,
            },
            "sumber": "open-meteo",
        }
    except Exception as e:
        logger.warning("Ambil cuaca gagal (%s, %s): %s", lat, lon, e)
        return None





URL_NOMINATIM = "https://nominatim.openstreetmap.org/search"
_CACHE_LOKASI = {}
_WAKTU_REQUEST_TERAKHIR = 0.0


def cari_lokasi(desa: str, kota: str) -> list[dict]:
    """Cari lokasi kebun di Indonesia dan kembalikan koordinatnya."""
    global _WAKTU_REQUEST_TERAKHIR

    nama = (desa or "").strip()
    kota = (kota or "").strip()

    if len(kota) < 2:
        return []

    def normalisasi(teks):
        teks = (teks or "").casefold().strip()
        for awalan in ("kabupaten ", "kab. ", "kota "):
            if teks.startswith(awalan):
                teks = teks[len(awalan):]
        return teks

    kata_kota = normalisasi(kota)

    def cari(query):
        global _WAKTU_REQUEST_TERAKHIR

        kunci = query.casefold()
        if kunci in _CACHE_LOKASI:
            return _CACHE_LOKASI[kunci]

        jeda = 1.1 - (time.monotonic() - _WAKTU_REQUEST_TERAKHIR)
        if jeda > 0:
            time.sleep(jeda)

        r = httpx.get(
            URL_NOMINATIM,
            params={
                "q": query,
                "format": "jsonv2",
                "addressdetails": 1,
                "limit": 10,
                "countrycodes": "id",
            },
            headers={"User-Agent": "SISTANI/1.0 (agriculture weather app)"},
            timeout=20,
        )
        _WAKTU_REQUEST_TERAKHIR = time.monotonic()
        r.raise_for_status()

        pilihan = []
        sudah_ada = set()

        for item in r.json():
            alamat = item.get("address") or {}
            if alamat.get("country_code", "").casefold() != "id":
                continue

            bagian = [
                str(alamat.get(k) or "")
                for k in (
                    "county", "city", "municipality", "state_district",
                    "region", "state", "village", "town", "suburb",
                    "city_district", "neighbourhood",
                )
            ]
            gabungan = " ".join(bagian).casefold()

            if kata_kota not in normalisasi(gabungan):
                continue

            try:
                lat, lon = float(item["lat"]), float(item["lon"])
            except (KeyError, TypeError, ValueError):
                continue

            if (lat, lon) in sudah_ada:
                continue
            sudah_ada.add((lat, lon))

            pilihan.append({
                "nama": item.get("name") or "",
                "alamat": item.get("display_name") or "",
                "admin1": alamat.get("state"),
                "admin2": alamat.get("county") or alamat.get("city"),
                "admin3": alamat.get("state_district") or alamat.get("city_district"),
                "admin4": alamat.get("village") or alamat.get("town") or alamat.get("suburb"),
                "negara": alamat.get("country", "Indonesia"),
                "latitude": lat,
                "longitude": lon,
            })

        _CACHE_LOKASI[kunci] = pilihan
        return pilihan

    try:
        if nama:
            hasil = cari(f"{nama}, {kota}, Indonesia")
            if hasil:
                return hasil

        return cari(f"{kota}, Indonesia")

    except Exception as e:
        logger.warning("Pencarian lokasi %r, %r gagal: %s", desa, kota, e)
        return []
