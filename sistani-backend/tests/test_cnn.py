
from types import SimpleNamespace

import pytest

from app.services import cnn


@pytest.fixture
def persiapan_cnn(monkeypatch):
    monkeypatch.setattr(
        cnn, "daftar_sayur_cnn_foto",
        lambda: {"cabai": {}},
    )
    monkeypatch.setattr(cnn, "_validasi_foto_gemini", lambda *args: None)
    monkeypatch.setattr(cnn, "_periksa_kualitas_foto", lambda *args: None)
    monkeypatch.setattr(cnn, "_muat", lambda *args: {})
    monkeypatch.setattr(
        cnn,
        "get_settings",
        lambda: SimpleNamespace(ambang_confidence=0.6),
    )


def test_cabai_others_sebagai_hasil_utama_ditolak(
    monkeypatch, persiapan_cnn
):
    monkeypatch.setattr(
        cnn,
        "_prediksi",
        lambda *args: (
            ["Others", "Curl Virus"],
            [0.85, 0.15],
        ),
    )

    with pytest.raises(cnn.FotoTidakCocok, match="belum dapat dikenali"):
        cnn.diagnosis_foto("foto-palsu.jpg", "cabai")


def test_cabai_others_tidak_muncul_sebagai_alternatif(
    monkeypatch, persiapan_cnn
):
    monkeypatch.setattr(
        cnn,
        "_prediksi",
        lambda *args: (
            ["Curl Virus", "Others", "Powdery Mildew"],
            [0.85, 0.10, 0.05],
        ),
    )

    hasil = cnn.diagnosis_foto("foto-palsu.jpg", "cabai")

    assert hasil["kelas"] == "Curl Virus"
    assert len(hasil["alternatif"]) == 1
    assert all(
        alternatif["nama"].lower() != "others"
        for alternatif in hasil["alternatif"]
    )
