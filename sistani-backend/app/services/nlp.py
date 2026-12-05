"""Diagnosis kerusakan tanaman dari teks gejala (NLP)."""
import re
import joblib
from fastapi import HTTPException

from app.config import get_settings
from app.services.penanganan import info_dari_label
from ml.paths import MODEL_NLP, MODEL_DIR

MODEL_KANDIDAT = MODEL_DIR / 'model_nlp_kandidat.joblib'

_model = None

# Bagian tanaman atau konteks pertanian.
KONTEKS_TANAMAN = {
    "tanaman", "daun", "batang", "akar", "buah", "bunga",
    "pucuk", "bibit", "pohon", "tangkai", "umbi", "biji",
    "pelepah", "malai", "tongkol", "polong", "ruas",
    "kebun", "sayur", "cabai", "tomat", "padi", "jagung",
    "terong", "mentimun", "timun", "labu", "kentang",
    "sawi", "buncis", "pare", "singkong", "pisang",
    "kacang", "bawang", "kakao", "cengkih",
}

# Kata yang menunjukkan adanya gejala atau gangguan.
INDIKATOR_GEJALA = {
    "layu", "menguning", "kuning", "mengering", "kering",
    "busuk", "membusuk", "bercak", "bintik", "berlubang",
    "bolong", "keriting", "menggulung", "rontok", "patah",
    "pucat", "menghitam", "hitam", "cokelat", "coklat",
    "putih", "berjamur", "jamur", "bertepung", "lengket",
    "berlendir", "lembek", "lunak", "mengerut", "kerdil",
    "terbakar", "melepuh", "robek", "dimakan", "gigitan",
    "ulat", "kutu", "tungau", "thrips", "serangga",
    "hama", "virus", "lendir", "mati", "menyusut",
    "mengecil", "menghitam", "terkulai", "berair",
    "tergenang", "retak", "terserang", "menyerang",
    "hawar", "blas", "mosaik", "tungro", "karat",
    "pengorok", "penggerek", "gada", "embun", "scald",
    "menghisap", "berubah", "tidak", "kurang",
}

def validasi_gejala(gejala: str) -> str:
    """Menolak teks yang tidak menjelaskan gejala tanaman."""
    teks = re.sub(r"\s+", " ", gejala.strip().lower())
    kata = set(re.findall(r"[a-zA-ZÀ-ÿ]+", teks))

    ada_konteks = bool(kata & KONTEKS_TANAMAN)
    ada_gejala = bool(kata & INDIKATOR_GEJALA)

    if not ada_konteks or not ada_gejala:
        raise HTTPException(
            status_code=422,
            detail=(
                "Deskripsi belum dikenali sebagai gejala kerusakan tanaman. "
                "Tuliskan bagian tanaman yang bermasalah dan gejala yang terlihat, "
                "misalnya: daun cabai menguning dan terdapat bercak cokelat."
            ),
        )

    # Menolak teks yang sebagian besar berupa rangkaian huruf acak.
    kata_panjang = [k for k in kata if len(k) >= 5]
    if kata_panjang:
        kata_tidak_wajar = [
            k for k in kata_panjang
            if not re.search(r"[aeiou]", k)
        ]
        if len(kata_tidak_wajar) / len(kata_panjang) > 0.4:
            raise HTTPException(
                status_code=422,
                detail="Teks tidak terbaca. Mohon tuliskan gejala tanaman dengan kata-kata yang jelas.",
            )

    return teks


def muat_model():
    global _model
    if _model is None:
        # Utamakan model kandidat versi 2 jika tersedia.
        if MODEL_KANDIDAT.exists():
            lokasi_model = MODEL_KANDIDAT
        else:
            lokasi_model = MODEL_NLP

        # Jika model resmi lama juga belum tersedia, buat model lama.
        if not lokasi_model.exists():
            from ml.train_nlp import latih
            latih(simpan=True)
            lokasi_model = MODEL_NLP

        data_model = joblib.load(lokasi_model)
        _model = data_model["pipeline"]

    return _model


def diagnosis_teks(gejala: str) -> dict:
    """Mengembalikan kelas terbaik, confidence, alternatif, dan saran."""
    teks = validasi_gejala(gejala)
    ambang = get_settings().ambang_confidence
    model = muat_model()

    proba = model.predict_proba([teks])[0]
    urut = proba.argsort()[::-1]

    kelas = str(model.classes_[urut[0]])
    confidence = float(proba[urut[0]])
    info = info_dari_label(kelas)

    alternatif = []
    for i in urut[1:3]:
        if proba[i] >= 0.10:
            alternatif.append({
                "nama": info_dari_label(str(model.classes_[i]))["nama"],
                "confidence": round(float(proba[i]), 4),
            })

    yakin = confidence >= ambang
    saran = None

    if not yakin:
        saran = (
            "Sistem belum cukup yakin dengan hasil ini. Ceritakan gejala lebih rinci, "
            "termasuk bagian tanaman yang terkena, warna, kondisi tanah, "
            "dan sejak kapan gejala muncul."
        )

    return {
        "kelas": kelas,
        "nama_diagnosis": info["nama"],
        "confidence": round(confidence, 4),
        "keyakinan": "yakin" if yakin else "kurang_yakin",
        "penyebab": info["penyebab"] if yakin else "",
        "penanganan": info["penanganan"] if yakin else [],
        "pencegahan": info["pencegahan"] if yakin else [],
        "alternatif": alternatif if yakin else [],
        "saran": saran,
    }
