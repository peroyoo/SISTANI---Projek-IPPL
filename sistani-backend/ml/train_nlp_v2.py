"""Melatih kandidat NLP SISTANI dari dataset gejala versi 2."""

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline

from ml.data_gejala_v2 import GEJALA_V2, NAMA_KATEGORI_V2
from ml.paths import MODEL_DIR

MODEL_KANDIDAT = MODEL_DIR / "model_nlp_kandidat.joblib"


def buat_pipeline():
    fitur = FeatureUnion([
        (
            "kata",
            TfidfVectorizer(
                ngram_range=(1, 2),
                sublinear_tf=True,
                min_df=1,
            ),
        ),
        (
            "huruf",
            TfidfVectorizer(
                analyzer="char_wb",
                ngram_range=(2, 5),
                sublinear_tf=True,
                min_df=1,
            ),
        ),
    ])

    return Pipeline([
        ("fitur", fitur),
        ("lr", LogisticRegression(
            C=5,
            max_iter=3000,
            class_weight="balanced",
        )),
    ])


def latih_v2():
    teks = []
    label = []

    for kelas, daftar_gejala in GEJALA_V2.items():
        for kalimat in daftar_gejala:
            teks.append(kalimat.strip().lower())
            label.append(kelas)

    pipeline = buat_pipeline()
    pipeline.fit(teks, label)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    data_model = {
        "pipeline": pipeline,
        "versi": 2,
        "jumlah_kategori": len(GEJALA_V2),
        "jumlah_data": len(teks),
        "nama_kategori": NAMA_KATEGORI_V2,
        "daftar_kategori": list(GEJALA_V2.keys()),
    }

    joblib.dump(data_model, MODEL_KANDIDAT)

    print("Model NLP kandidat berhasil dilatih.")
    print("Jumlah kategori:", len(GEJALA_V2))
    print("Jumlah kalimat:", len(teks))
    print("Lokasi:", MODEL_KANDIDAT)


if __name__ == "__main__":
    latih_v2()
