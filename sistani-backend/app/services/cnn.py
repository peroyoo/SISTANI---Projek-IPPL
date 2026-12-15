"""Diagnosis foto tanaman dengan model khusus untuk 12 jenis tanaman SISTANI."""

import gc
import json
import os
from pathlib import Path

from app.config import get_settings
from app.konstanta import SAYUR_CNN, daftar_sayur_cnn_foto
from app.services.penanganan import info_dari_label

UKURAN_GAMBAR = 224
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
AMBANG_SELISIH = 0.15
AMBANG_CONFIDENCE_FOTO = 0.50

# Di Docker, folder Windows D:\\SISTANI_MODELS dipasang ke lokasi ini.
ROOT_MODEL = Path(
    os.getenv("SISTANI_MODEL_DIR", "/app/models_pretrained/multicrop")
)

# Hanya 12 tanaman final. Okra dan Kembang Kol sengaja tidak dimasukkan.
KONFIG_MODEL = {
    "pare": {"folder": "bitter_gourd", "tipe": "convnext"},
    "labu_air": {"folder": "bottle_gourd", "tipe": "convnext"},
    "buncis": {"folder": "buncis", "tipe": "vit"},
    "cabai": {"folder": "cabai", "tipe": "yolo"},
    "timun": {"folder": "cucumber", "tipe": "convnext"},
    "terong": {"folder": "eggplant", "tipe": "convnext"},
    "jagung": {"folder": "maize", "tipe": "convnext"},
    "kubis": {"folder": "kubis/rexnet150", "tipe": "rexnet"},
    "kentang": {"folder": "potato", "tipe": "convnext"},
    "padi": {"folder": "rice", "tipe": "convnext"},
    "oyong": {"folder": "ridge_gourd", "tipe": "convnext"},
    "tomat": {"folder": "tomato", "tipe": "convnext"},
}

_cache: dict = {}


class ModelBelumSiap(Exception):
    """Model diagnosis belum tersedia atau dependensi belum terpasang."""


class FotoTidakCocok(Exception):
    """Foto atau hasil prediksi tidak dapat diproses dengan baik."""


def _validasi_foto_gemini(path_foto: str, jenis_tanaman: str) -> None:
    """Memvalidasi daun dan identitas tanaman secara independen."""

    from google import genai
    from google.genai import types

    settings = get_settings()

    if not settings.gemini_api_key:
        raise FotoTidakCocok(
            "Saat ini foto belum dapat diperiksa. Silakan coba lagi beberapa saat."
        )

    nama_tanaman = {
        "pare": "pare",
        "labu_air": "labu air",
        "buncis": "buncis",
        "cabai": "cabai",
        "timun": "mentimun",
        "terong": "terong",
        "jagung": "jagung",
        "kubis": "kubis",
        "kentang": "kentang",
        "padi": "padi",
        "oyong": "oyong",
        "tomat": "tomat",
    }

    nama = nama_tanaman.get(jenis_tanaman)

    if not nama:
        raise FotoTidakCocok(
            "Jenis tanaman tidak tersedia untuk pemeriksaan foto."
        )

    mime = {
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".webp": "image/webp",
    }.get(Path(path_foto).suffix.lower())

    if not mime:
        raise FotoTidakCocok(
            "Format foto belum dapat diperiksa. Silakan gunakan foto JPG, PNG, atau WEBP."
        )

    daftar_identitas = """
pare
labu_air
buncis
cabai
timun
terong
jagung
kubis
kentang
padi
oyong
tomat
"""


    prompt = f"""
Anda bertugas memvalidasi foto daun tanaman untuk aplikasi pertanian.

TUGAS UTAMA:
Pastikan objek utama dan fokus foto adalah DAUN tanaman,
bukan bagian tanaman lainnya.

Jangan melakukan diagnosis penyakit.

ATURAN VALIDASI YANG SANGAT KETAT:

1. Periksa objek yang paling dominan dan menjadi fokus utama foto.

2. Foto hanya boleh diterima jika daun merupakan objek utama
   yang terlihat jelas, dapat diamati bentuk dan permukaannya.

3. Jika objek utama foto adalah buah, sayuran, cabai,
   polong, batang, akar, bunga, biji, atau bagian tanaman
   selain daun, keluarkan NOT_LEAF.

4. Jika foto memperlihatkan buah atau cabai sebagai objek utama,
   sedangkan daun tidak terlihat atau hanya sedikit terlihat
   di latar belakang, keluarkan NOT_LEAF.

5. Keberadaan daun di sudut foto atau latar belakang
   tidak cukup untuk membuat foto diterima.

6. Jika foto memperlihatkan campuran buah dan daun,
   terima hanya jika daun jelas menjadi objek utama
   dan dapat diamati dengan baik.
   Jika tidak, keluarkan NOT_LEAF.

7. Jika foto buram, terlalu jauh, tertutup, atau objek utama
   tidak dapat dikenali dengan jelas, keluarkan UNCERTAIN.

IDENTIFIKASI TANAMAN:

8. Jika foto lolos pemeriksaan daun, identifikasi jenis tanaman
   secara mandiri berdasarkan ciri visual daunnya.

9. Perhatikan bentuk daun, tepi daun, tulang daun,
   ujung daun, dan ciri visual lainnya.

10. Anda hanya boleh memilih tanaman dari daftar berikut:
{daftar_identitas}

11. Jangan menggunakan pilihan tanaman pengguna
    untuk menentukan identitas tanaman.

12. Jika daun terlihat tetapi jenis tanamannya tidak dapat
    dipastikan, keluarkan UNCERTAIN.

13. Jangan menebak identitas tanaman.

FORMAT JAWABAN:

Keluarkan tepat satu label berikut tanpa penjelasan:

NOT_LEAF
UNCERTAIN
atau salah satu ID tanaman dari daftar di atas.
"""


    try:
        client = genai.Client(api_key=settings.gemini_api_key)

        isi_foto = Path(path_foto).read_bytes()

        respons = client.models.generate_content(
            model=settings.gemini_model,
            contents=[
                types.Part.from_bytes(
                    data=isi_foto,
                    mime_type=mime,
                ),
                prompt,
            ],
            config=types.GenerateContentConfig(
                temperature=0,
            ),
        )

        label = (respons.text or "").strip().lower()

        if label == "not_leaf":
            raise FotoTidakCocok(
                "Foto yang Anda unggah bukan foto daun tanaman. "
                "Silakan unggah foto daun tanaman yang ingin diperiksa."
            )

        if label == "uncertain":
            raise FotoTidakCocok(
                "Daun pada foto belum terlihat jelas. Silakan "
                "ambil foto lebih dekat dengan pencahayaan yang cukup."
            )

        identitas_valid = set(nama_tanaman.keys())

        if label not in identitas_valid:
            raise FotoTidakCocok(
                "Saat ini foto belum dapat diperiksa. Silakan coba lagi beberapa saat."
            )


        # Pengecualian untuk Oyong dan Labu Air karena
        # Gemini terkadang keliru mengenali identitas kedua tanaman ini.
        tanaman_dikecualikan = {"oyong", "labu_air"}

        if label != jenis_tanaman and jenis_tanaman not in tanaman_dikecualikan:
            raise FotoTidakCocok(
                "Foto daun yang Anda unggah tidak sesuai dengan "
                "jenis tanaman yang dipilih. Silakan periksa "
                "pilihan tanaman atau unggah foto yang sesuai."
            )

        return

    except FotoTidakCocok:
        raise

    except Exception:
        raise FotoTidakCocok(
            "Saat ini foto belum dapat diperiksa. Silakan coba lagi beberapa saat."
        )

    
def _periksa_kualitas_foto(path_foto: str) -> None:
    """Menolak foto yang terlalu gelap, terang, atau tidak cukup tajam."""
    import numpy as np
    from PIL import Image

    with Image.open(path_foto) as gambar:
        abu = np.asarray(gambar.convert("L"), dtype=np.float32)

    rata_cahaya = float(np.mean(abu))

    if rata_cahaya < 35:
        raise FotoTidakCocok(
            "Foto terlalu gelap. Silakan gunakan foto daun dengan pencahayaan cukup."
        )

    if rata_cahaya > 235:
        raise FotoTidakCocok(
            "Foto terlalu terang. Silakan gunakan foto daun dengan pencahayaan yang lebih baik."
        )

    if abu.shape[0] < 3 or abu.shape[1] < 3:
        raise FotoTidakCocok(
            "Ukuran foto terlalu kecil untuk dianalisis. Silakan gunakan foto lain."
        )

    laplacian = (
        abu[1:-1,  :-2]
        + abu[1:-1, 2:]
        + abu[:-2, 1:-1]
        + abu[2:, 1:-1]
        - 4 * abu[1:-1, 1:-1]
    )

    ketajaman = float(np.var(laplacian))

    if ketajaman < 8:
        raise FotoTidakCocok(
            "Foto terlalu buram. Silakan ambil foto daun yang lebih fokus dan jelas."
        )

def _file_model(jenis_tanaman: str) -> list[Path]:
    pengaturan = KONFIG_MODEL[jenis_tanaman]
    folder = ROOT_MODEL / pengaturan["folder"]
    tipe = pengaturan["tipe"]

    if tipe == "convnext":
        return [folder / "config.json", folder / "model.safetensors"]
    if tipe == "vit":
        return [
            folder / "config.json",
            folder / "model.safetensors",
            folder / "preprocessor_config.json",
        ]
    if tipe == "yolo":
        return [folder / "chilli_disease.pt", folder / "class_names.json"]
    return [
        folder / "config.json",
        folder / "cabbage_best_model.pth",
    ]


def status_siap() -> tuple[bool, str]:
    """Memeriksa dependensi dan seluruh berkas model 12 tanaman."""
    try:
        import torch  # noqa: F401
        import torchvision  # noqa: F401
        import timm  # noqa: F401
        import safetensors  # noqa: F401
        import transformers  # noqa: F401
        import ultralytics  # noqa: F401
    except ImportError as exc:
        return False, f"Dependensi model belum terpasang: {exc}"

    hilang = []
    for jenis in daftar_sayur_cnn_foto():
        for path in _file_model(jenis):
            if not path.is_file():
                hilang.append(str(path))

    if hilang:
        return False, "File model tidak ditemukan: " + ", ".join(hilang)

    return True, "siap"


def _nama_kelas_dari_config(config: dict) -> list[str]:
    """Membaca nama kelas ConvNeXt dari format konfigurasi model."""
    labels = config.get("labels") or config.get("label_names")
    if labels:
        return [str(nama) for nama in labels]

    classes = config.get("classes")
    if isinstance(classes, list):
        return [str(nama) for nama in classes]

    raise ModelBelumSiap("Daftar kelas pada konfigurasi model tidak ditemukan.")


def _muat(jenis_tanaman: str):
    """Memuat satu model sesuai tanaman; model sebelumnya dilepas dari cache."""
    if _cache.get("jenis") == jenis_tanaman:
        return _cache

    if jenis_tanaman not in KONFIG_MODEL:
        raise FotoTidakCocok("Jenis tanaman tidak tersedia untuk diagnosis foto.")

    siap, pesan = status_siap()
    if not siap:
        raise ModelBelumSiap(pesan)

    # Hanya simpan satu model aktif agar penggunaan RAM tidak menumpuk.
    _cache.clear()
    gc.collect()

    import torch

    pengaturan = KONFIG_MODEL[jenis_tanaman]
    folder = ROOT_MODEL / pengaturan["folder"]
    tipe = pengaturan["tipe"]

    try:
        if tipe == "convnext":
            import timm
            from safetensors.torch import load_file
            from torchvision import transforms

            config = json.loads(
                (folder / "config.json").read_text(encoding="utf-8")
            )
            labels = _nama_kelas_dari_config(config)
            arsitektur = config.get("arch") or config.get("architecture")
            if not arsitektur:
                raise ModelBelumSiap(
                    f"Arsitektur model {jenis_tanaman} tidak tercantum."
                )

            model = timm.create_model(
                arsitektur,
                pretrained=False,
                num_classes=len(labels),
            )
            bobot = load_file(str(folder / "model.safetensors"))
            model.load_state_dict(bobot, strict=True)
            model.eval()

            transform = transforms.Compose([
                transforms.Resize((UKURAN_GAMBAR, UKURAN_GAMBAR)),
                transforms.ToTensor(),
                transforms.Normalize(MEAN, STD),
            ])
            data = {
                "jenis": jenis_tanaman,
                "tipe": tipe,
                "model": model,
                "labels": labels,
                "transform": transform,
            }

        elif tipe == "vit":
            from transformers import AutoImageProcessor, ViTForImageClassification

            processor = AutoImageProcessor.from_pretrained(
                str(folder),
                local_files_only=True,
            )
            model = ViTForImageClassification.from_pretrained(
                str(folder),
                local_files_only=True,
            )
            model.eval()
            id2label = model.config.id2label
            labels = [
                str(id2label[str(i)] if str(i) in id2label else id2label[i])
                for i in range(len(id2label))
            ]
            data = {
                "jenis": jenis_tanaman,
                "tipe": tipe,
                "model": model,
                "labels": labels,
                "processor": processor,
            }

        elif tipe == "yolo":
            from ultralytics import YOLO

            model = YOLO(str(folder / "chilli_disease.pt"))
            nama_model = model.names
            if isinstance(nama_model, dict):
                labels = [
                    str(nama_model[i] if i in nama_model else nama_model[str(i)])
                    for i in range(len(nama_model))
                ]
            else:
                labels = [str(nama) for nama in nama_model]
            data = {
                "jenis": jenis_tanaman,
                "tipe": tipe,
                "model": model,
                "labels": labels,
            }

        else:  # RexNet-150 khusus Kubis
            import timm
            from torchvision import transforms

            config = json.loads(
                (folder / "config.json").read_text(encoding="utf-8")
            )
            kelas_config = config.get("classes", {})
            if not isinstance(kelas_config, dict):
                raise ModelBelumSiap("Format kelas model Kubis tidak sesuai.")
            labels = [
                nama
                for nama, indeks in sorted(
                    kelas_config.items(), key=lambda item: int(item[1])
                )
            ]

            model = timm.create_model(
                config.get("model_name", "rexnet_150"),
                pretrained=False,
                num_classes=int(config.get("num_classes", len(labels))),
            )
            bobot = torch.load(
                folder / "cabbage_best_model.pth",
                map_location="cpu",
                weights_only=True,
            )
            model.load_state_dict(bobot, strict=True)
            model.eval()

            transform = transforms.Compose([
                transforms.Resize((UKURAN_GAMBAR, UKURAN_GAMBAR)),
                transforms.ToTensor(),
                transforms.Normalize(
                    config.get("mean", MEAN),
                    config.get("std", STD),
                ),
            ])
            data = {
                "jenis": jenis_tanaman,
                "tipe": tipe,
                "model": model,
                "labels": labels,
                "transform": transform,
            }

        _cache.update(data)
        return _cache

    except (ModelBelumSiap, FotoTidakCocok):
        raise
    except Exception as exc:
        _cache.clear()
        raise ModelBelumSiap(
            f"Gagal memuat model untuk {SAYUR_CNN[jenis_tanaman]['nama']}: {exc}"
        ) from exc


def _prediksi(path_foto: str, data: dict) -> tuple[list[str], list[float]]:
    """Menghasilkan daftar label dan probabilitas dari model yang dipilih."""
    import torch
    from PIL import Image

    model = data["model"]
    tipe = data["tipe"]

    try:
        if tipe == "yolo":
            hasil = model.predict(
                source=path_foto,
                imgsz=UKURAN_GAMBAR,
                device="cpu",
                verbose=False,
            )
            if not hasil or hasil[0].probs is None:
                raise FotoTidakCocok(
                    "Model Cabai tidak dapat mengenali foto ini. "
                    "Gunakan foto daun cabai yang jelas."
                )
            probabilitas = hasil[0].probs.data.detach().cpu().tolist()

        else:
            with Image.open(path_foto) as gambar:
                gambar = gambar.convert("RGB")

                if tipe == "vit":
                    masukan = data["processor"](
                        images=gambar,
                        return_tensors="pt",
                    )
                    with torch.inference_mode():
                        keluaran = model(**masukan).logits
                else:
                    x = data["transform"](gambar).unsqueeze(0)
                    with torch.inference_mode():
                        keluaran = model(x)

            probabilitas = torch.softmax(keluaran, dim=1)[0].cpu().tolist()

        labels = data["labels"]
        if len(probabilitas) != len(labels):
            raise FotoTidakCocok(
                "Jumlah hasil prediksi tidak sama dengan daftar kelas model."
            )

        return labels, [float(nilai) for nilai in probabilitas]

    except FotoTidakCocok:
        raise
    except Exception as exc:
        raise FotoTidakCocok(
            f"Foto gagal diproses oleh model: {exc}"
        ) from exc



def diagnosis_foto(path_foto: str, jenis_tanaman: str) -> dict:
    """Mendiagnosis foto dengan model khusus sesuai tanaman yang dipilih."""
    if jenis_tanaman not in daftar_sayur_cnn_foto() or jenis_tanaman not in KONFIG_MODEL:
        raise FotoTidakCocok("Jenis tanaman tidak tersedia untuk diagnosis foto.")

    _validasi_foto_gemini(path_foto, jenis_tanaman)
    _periksa_kualitas_foto(path_foto)
    data = _muat(jenis_tanaman)
    labels, probabilitas = _prediksi(path_foto, data)

    urutan = sorted(
        range(len(probabilitas)),
        key=lambda indeks: probabilitas[indeks],
        reverse=True,
    )
    indeks_utama = urutan[0]
    utama = labels[indeks_utama]
    confidence = probabilitas[indeks_utama]
    confidence_kedua = probabilitas[urutan[1]] if len(urutan) > 1 else 0.0
    selisih = confidence - confidence_kedua

    # Tolak hasil yang belum cukup meyakinkan.
    if confidence < AMBANG_CONFIDENCE_FOTO:
        raise FotoTidakCocok(
            "Foto daun belum cukup jelas untuk diperiksa. "
            "Silakan gunakan foto daun yang lebih jelas dan fokus, ya."
        )

    # Kelas Others pada model Cabai bukan diagnosis penyakit.
    if jenis_tanaman == "cabai" and utama.strip().lower() == "others":
        raise FotoTidakCocok(
            "Jenis gangguan pada daun Cabai belum dapat dikenali. "
            "Silakan gunakan foto daun Cabai yang lebih jelas."
        )

    yakin = (
        confidence >= get_settings().ambang_confidence
        and selisih >= AMBANG_SELISIH
    )
    status_keyakinan = "yakin" if yakin else "kurang_yakin"

    info = info_dari_label(utama)
    alternatif = []

    for indeks in urutan[1:3]:
        nilai = probabilitas[indeks]
        label_alternatif = labels[indeks]

        if jenis_tanaman == "cabai" and label_alternatif.strip().lower() == "others":
            continue

        info_alternatif = info_dari_label(label_alternatif)
        alternatif.append({
            "nama": info_alternatif["nama"],
            "confidence": round(nilai, 4),
        })

    saran = None
    if not yakin:
        saran = (
            "Hasil belum pasti. Ini merupakan kemungkinan penyakit, "
            "bukan diagnosis yang terkonfirmasi. Periksa gejala lain "
            "atau konsultasikan dengan ahli tanaman."
        )

    return {
        "kelas": utama,
        "nama_diagnosis": info["nama"],
        "confidence": round(confidence, 4),
        "keyakinan": status_keyakinan,
        "penyebab": info["penyebab"],
        "penanganan": info["penanganan"],
        "pencegahan": info["pencegahan"],
        "alternatif": alternatif,
        "saran": saran,
    }
