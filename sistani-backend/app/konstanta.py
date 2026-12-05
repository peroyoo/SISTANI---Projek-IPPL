"""Daftar sayur dan jenis tanah yang boleh dipilih petani.

Angka "hst" (hari setelah tanam sampai panen pertama), "suhu_opt" dan "air_opt"
adalah perkiraan umum agronomi, dipakai untuk membuat data latih awal model
prediksi panen. Ganti dengan data kebun asli jika sudah terkumpul.
"""
from app.config import get_settings

SAYUR = {
    "kangkung":      {"nama": "Kangkung",      "hst": 28,  "suhu_opt": 28, "air_opt": 7.0},
    "bayam":         {"nama": "Bayam",         "hst": 30,  "suhu_opt": 28, "air_opt": 6.0},
    "sawi":          {"nama": "Sawi",          "hst": 35,  "suhu_opt": 26, "air_opt": 6.0},
    "kol":           {"nama": "Kol",           "hst": 85,  "suhu_opt": 24, "air_opt": 5.0},
    "wortel":        {"nama": "Wortel",        "hst": 100, "suhu_opt": 22, "air_opt": 5.0},
    "tomat":         {"nama": "Tomat",         "hst": 85,  "suhu_opt": 25, "air_opt": 6.0},
    "cabai_rawit":   {"nama": "Cabai rawit",   "hst": 110, "suhu_opt": 27, "air_opt": 5.0},
    "cabai_merah":   {"nama": "Cabai merah",   "hst": 105, "suhu_opt": 26, "air_opt": 5.0},
    "terong":        {"nama": "Terong",        "hst": 80,  "suhu_opt": 27, "air_opt": 6.0},
    "timun":         {"nama": "Timun",         "hst": 50,  "suhu_opt": 27, "air_opt": 6.5},
    "kacang_panjang": {"nama": "Kacang panjang", "hst": 55, "suhu_opt": 28, "air_opt": 5.5},
    "buncis":        {"nama": "Buncis",        "hst": 55,  "suhu_opt": 24, "air_opt": 5.5},
    "cabai":          {"nama": "Cabai",          "hst": 105, "suhu_opt": 27, "air_opt": 5.0},
    "kubis":           {"nama": "Kubis",           "hst": 85,  "suhu_opt": 24, "air_opt": 5.0},
    "pare":            {"nama": "Pare",            "hst": 55,  "suhu_opt": 27, "air_opt": 6.0},
    "jagung":          {"nama": "Jagung",          "hst": 100, "suhu_opt": 27, "air_opt": 6.0},
    "padi":            {"nama": "Padi",            "hst": 110, "suhu_opt": 27, "air_opt": 7.0},
    "kentang":         {"nama": "Kentang",         "hst": 100, "suhu_opt": 20, "air_opt": 5.0},
    "oyong":           {"nama": "Oyong / gambas",  "hst": 55,  "suhu_opt": 27, "air_opt": 6.0},
    "labu_air":        {"nama": "Labu air",        "hst": 70,  "suhu_opt": 27, "air_opt": 6.0},
    "kembang_kol":     {"nama": "Kembang kol",     "hst": 75,  "suhu_opt": 24, "air_opt": 5.0},
    "kacang_hijau":    {"nama": "Kacang hijau",    "hst": 60,  "suhu_opt": 28, "air_opt": 5.0},
    "okra":            {"nama": "Okra",            "hst": 60,  "suhu_opt": 28, "air_opt": 5.5},
}

# Tanaman yang tersedia pada dataset CNN untuk pilihan Data Kebun.
# Nilai kelas_cnn harus sesuai nama tanaman dalam kelas_cnn.json.
SAYUR_CNN = {
    "pare":      {"nama": "Pare", "kelas_cnn": "Bitter Gourd"},
    "labu_air":  {"nama": "Labu Botol", "kelas_cnn": "Bottle Gourd"},
    "buncis":    {"nama": "Buncis", "kelas_cnn": "Bean"},
    "cabai":     {"nama": "Cabai", "kelas_cnn": "Chilli"},
    "timun":     {"nama": "Mentimun", "kelas_cnn": "Cucumber"},
    "terong":    {"nama": "Terong", "kelas_cnn": "Eggplant"},
    "jagung":    {"nama": "Jagung", "kelas_cnn": "Corn"},
    "kubis":     {"nama": "Kubis", "kelas_cnn": "Cabbage"},
    "kentang":   {"nama": "Kentang", "kelas_cnn": "Potato"},
    "padi":      {"nama": "Padi", "kelas_cnn": "Rice"},
    "oyong":     {"nama": "Oyong", "kelas_cnn": "Ridge gourd"},
    "tomat":     {"nama": "Tomat", "kelas_cnn": "Tomato"},
}

def daftar_sayur_cnn_foto():
    """Mengambil tanaman diagnosis foto sesuai pengaturan lingkungan."""
    pengaturan = get_settings().sistani_foto_tanaman.strip()

    if not pengaturan:
        return SAYUR_CNN

    tanaman_aktif = {
        kode.strip()
        for kode in pengaturan.split(",")
        if kode.strip()
    }

    return {
        kode: data
        for kode, data in SAYUR_CNN.items()
        if kode in tanaman_aktif
    }

TANAH = {
    "liat":     "Tanah liat",
    "lempung":  "Tanah lempung",
    "berpasir": "Tanah berpasir",
    "gambut":   "Tanah gambut",
    "podsolik": "Tanah podsolik (merah-kuning)",
}

# Dipakai jika layanan cuaca tidak bisa dihubungi (perkiraan iklim tropis pesisir Kaltim).
CUACA_DEFAULT = {"suhu_rata": 27.5, "curah_hujan_rata": 8.0, "kelembapan_rata": 82.0}
