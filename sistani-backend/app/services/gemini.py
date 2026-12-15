import json
import math
import re
import time

from fastapi import HTTPException
from google import genai
from google.genai import types

from app.config import get_settings


PESAN_TIDAK_RELEVAN = (
    "Deskripsi belum menjelaskan kondisi tanaman. "
    "Silakan tulis nama tanaman dan gejala yang terlihat, ya."
)

PESAN_JENIS_TANAMAN = (
    "Nama tanaman belum disebutkan. Silakan tulis jenis tanaman yang diperiksa, "
    "misalnya cabai, tomat, atau terong, beserta gejala yang terlihat."
)

PESAN_GEJALA_KURANG_JELAS = (
    "Informasi kondisi tanaman belum cukup jelas. "
    "Sebutkan nama tanaman, bagian yang bermasalah, "
    "dan gejala yang terlihat, misalnya daun menguning, "
    "bercak pada daun, atau batang layu."
)

PESAN_TANAMAN_TIDAK_COCOK = (
    "Jenis tanaman pada deskripsi berbeda dengan tanaman di kebun yang dipilih. "
    "Silakan periksa kembali pilihan kebun atau perbaiki deskripsi agar "
    "jenis tanamannya sesuai sebelum melakukan pemeriksaan."
)

PESAN_BANYAK_TANAMAN = (
    "Mohon periksa satu jenis tanaman saja dalam satu pemeriksaan, ya. "
    "Deskripsi Anda menyebutkan lebih dari satu jenis tanaman. "
    "Silakan tuliskan nama satu tanaman beserta gejala kerusakannya "
    "agar hasil pemeriksaan lebih tepat."
)

PESAN_LAYANAN_SIBUK = (
    "Maaf, layanan pemeriksaan tanaman sedang ramai. "
    "Hasil pemeriksaan belum bisa diberikan sekarang. "
    "Silakan coba beberapa saat lagi, ya."
)


def _hasil_kurang_informasi() -> dict:
    """Hasil aman ketika gejala tanaman belum cukup jelas."""
    return {
        "kelas": "gemini",
        "nama_diagnosis": "Belum dapat ditentukan",
        "confidence": 0.3,
        "keyakinan": "kurang_yakin",
        "penyebab": "",
        "penanganan": [],
        "pencegahan": [],
        "alternatif": [],
        "saran": None,
    }

def _validasi_input_teks(gejala: str) -> None:
    """Menolak input yang tidak berisi informasi tanaman."""
    teks = gejala.strip()

    # Input yang hanya berisi emoji, angka, atau simbol.
    if not any(huruf.isalpha() for huruf in teks):
        raise HTTPException(
            status_code=422,
            detail=(
                "Deskripsi belum menjelaskan kondisi tanaman. "
                "Silakan tulis nama tanaman dan gejala yang terlihat "
                "menggunakan kata-kata, ya."
            ),
        )

    jumlah_karakter_valid = sum(
       1 for karakter in teks
       if karakter.isalnum() or karakter.isspace()
)

    if jumlah_karakter_valid < 30:
        raise HTTPException(
            status_code=422,
            detail=(
                "Deskripsi belum cukup menjelaskan kondisi tanaman. "
                "Silakan tuliskan nama tanaman, bagian yang bermasalah, "
                "dan gejala yang terlihat, ya."
            ),
        )

    # Mendeteksi laporan yang cukup panjang tetapi tidak
    # menjelaskan gejala konkret pada tanaman.
    kata_gejala = (
    	# Perubahan warna & bercak
    	"menguning", "kuning", "menghitam", "hitam", "memutih", "putih",
    	"kecokelatan", "cokelat", "pucat", "klorosis", "bercak", "bintik",
    	"berbintik", "totol", "belang", "mosaik", "gosong", "terbakar",

   	# Kerusakan fisik & bentuk
    	"berlubang", "lubang", "bolong", "berlobang", "robek", "sobek",
    	"patah", "roboh", "rebah", "terkelupas", "retak", "pecah",
    	"memar", "lecet", "keriting", "menggulung", "melengkung", "melintir",
    	"keriput", "kisut", "mengkerut", "bengkak", "benjol", "puru",

    	# Kondisi jaringan & pembusukan
    	"layu", "lemas", "terkulai", "kering", "mengering", "busuk",
    	"membusuk", "pembusukan", "berlendir", "berair", "lembek", "lunak",
    	"bau", "berbau", "kapang", "berjamur", "jamur", "tepung", "lapisan",

    	# Pertumbuhan & kerontokan
    	"rontok", "gugur", "mati", "mati pucuk", "kerdil", "kecil",
    	"pertumbuhan lambat", "terhambat", "stagnan", "tidak tumbuh",
    	"tidak berbuah", "gagal panen", "jelek", "rusak", "kerusakan",

    	# Hama, penyakit & lingkungan
    	"hama", "ulat", "kutu", "serangga", "wereng", "tungau", "thrips",
    	"patek", "antraknosa", "karat", "penyakit", "terserang", "serang",
    	"digigit", "dimakan", "digerogoti", "kekurangan", "nutrisi",
        "defisiensi", "racun", "keracunan", "kebanjiran", "terendam", "kekeringan",

    	# Kondisi sehat & pertumbuhan positif
    	"sehat", "baik", "subur", "segar", "hijau", "hijau pekat",
    	"rimbun", "lebat", "kokoh", "tegak", "kuat", "normal",
    	"tumbuh", "berkembang", "tunas", "bertunas", "berbunga",
    	"berbuah", "panen", "mulus", "bersih", "cerah", "prima",
     )

    teks_normal = teks.lower()

    if not any(kata in teks_normal for kata in kata_gejala):
        raise HTTPException(
            status_code=422,
            detail=PESAN_GEJALA_KURANG_JELAS,
        )
    # Mendeteksi satu kata yang diulang tanpa informasi tambahan.
    teks_ringkas = re.sub(r"[^a-z]", "", teks.lower())

    if re.fullmatch(r"([a-z]{3,})\1{1,}", teks_ringkas):
        raise HTTPException(
            status_code=422,
            detail=(
                "Deskripsi hanya menyebutkan nama tanaman berulang. "
                "Silakan tambahkan gejala yang terlihat, "
                "misalnya daun menguning atau batang layu, ya."
            ),
        )


def _daftar_teks(nilai, batas: int = 10) -> list:
    """Ambil hanya isi daftar yang berupa teks."""
    if not isinstance(nilai, list):
        return []

    hasil = []
    for item in nilai:
        if isinstance(item, str) and item.strip():
            hasil.append(item.strip()[:1000])
        if len(hasil) >= batas:
            break

    return hasil


def _confidence(nilai) -> float:
    """Periksa confidence agar berupa angka yang valid."""
    if isinstance(nilai, bool):
        raise ValueError("Confidence tidak boleh berupa boolean.")

    angka = float(nilai)

    if not math.isfinite(angka):
        raise ValueError("Confidence bukan angka yang valid.")

    return max(0.0, min(1.0, angka))


def _layanan_sibuk(error: Exception) -> bool:
    pesan = str(error).lower()
    tanda_sibuk = (
        "429",
        "503",
        "unavailable",
        "resource_exhausted",
        "high demand",
        "overloaded",
        "rate limit",
        "quota",
        "too many requests",
    )
    return any(tanda in pesan for tanda in tanda_sibuk)


def diagnosis_teks(gejala: str, jenis_tanaman: str | None = None) -> dict:
    _validasi_input_teks(gejala)

    settings = get_settings()

    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "Layanan pemeriksaan tanaman belum dikonfigurasi. "
                "Silakan hubungi pengelola aplikasi."
            ),
        )

    prompt = f"""
Kamu adalah asisten pemeriksaan kondisi tanaman untuk aplikasi SISTANI.
Analisis laporan pengguna dalam bahasa Indonesia.

JENIS TANAMAN DARI DATA KEBUN (jika tersedia):
{jenis_tanaman or "Tidak tersedia; periksa apakah nama tanaman disebutkan dalam laporan."}

LAPORAN PENGGUNA:
{gejala}

TUGAS PERTAMA: KLASIFIKASIKAN ISI LAPORAN.


Isi status_input dengan salah satu nilai berikut:

0. "banyak_tanaman"
   Jika pengguna secara jelas menyebutkan dua atau lebih jenis tanaman
   dalam satu laporan, baik data kebun tersedia maupun tidak.
   Contoh:
   - "Daun cabai dan tomat sama-sama menguning"
   - "Padi dan jagung terkena bercak daun"
   - "Tanaman cabai, terong, dan tomat mengalami kerusakan"

   Jangan menghitung bagian tanaman seperti daun, batang, dan akar
   sebagai jenis tanaman berbeda.
   Jangan menghitung nama hama atau penyakit sebagai jenis tanaman.

1. "tanaman_tidak_cocok"
   Jika hanya ada satu jenis tanaman yang disebutkan pengguna,
   tetapi jenis tersebut berbeda dari jenis tanaman pada data kebun.
   Abaikan perbedaan istilah yang sebenarnya merujuk pada tanaman
   yang sama, misalnya cabai dan cabai rawit jika konteksnya sama.

2. "perlu_jenis_tanaman"
   Jika laporan membahas gejala tanaman, tetapi nama tanaman tidak tersedia
   dari data kebun dan tidak disebutkan dengan jelas dalam laporan.

3. "tidak_relevan"
   Jika laporan tidak membahas tanaman, kondisi tanaman, gejala,
   penyakit, hama, atau gangguan pertumbuhan tanaman.
   Contoh: "Aku sudah mandi", "Halo apa kabar", "Saya mau tidur".

4. "kurang_informasi"
   Hanya jika laporan membahas tanaman tetapi tidak menyebutkan gejala
   konkret yang dapat diamati.
   Contoh: "Tanamanku kenapa ya", "Tanaman saya sakit".

5. "tanaman_sehat"
   Jika pengguna secara jelas menyatakan tanaman tumbuh baik,
   sehat, dan tidak mengalami gejala kerusakan.
   Contoh:
   - "Tanaman cabai saya tumbuh dengan baik dan sehat"
   - "Tomat saya sehat, daunnya hijau dan tidak ada hama"

   Jangan gunakan status ini jika pengguna menyebutkan gejala
   kerusakan, meskipun ada bagian tanaman yang terlihat sehat.

6. "relevan"
   Jika laporan menjelaskan gejala atau gangguan tanaman yang dapat
   dianalisis, meskipun informasi belum lengkap.
   Contoh: "Daun cabai menguning dan memiliki bercak cokelat".

ATURAN PENTING:
- Jika pengguna menyebutkan dua atau lebih jenis tanaman secara jelas,
  selalu pilih status_input "banyak_tanaman", baik data kebun tersedia maupun tidak.
- Prioritaskan status_input "banyak_tanaman" daripada "tanaman_tidak_cocok".
  Jadi, jika dua tanaman disebutkan dan salah satunya berbeda dari tanaman kebun,
  tetap pilih "banyak_tanaman".
- Jangan diam-diam mengganti nama tanaman yang disebut pengguna dengan tanaman dari kebun.
- Jika jenis tanaman dari kebun cocok dengan tanaman yang disebut pengguna, gunakan jenis tanaman kebun sebagai konteks.
- Jika data kebun tidak tersedia, gunakan nama tanaman yang benar-benar disebutkan pengguna.
- Jika jenis tanaman tidak diketahui, pilih status_input "perlu_jenis_tanaman"; jangan menebak.
- Gejala konkret seperti daun menguning, bercak putih, bercak cokelat, daun berlubang, layu, atau busuk sudah cukup untuk dianalisis sebagai indikasi awal.
- Informasi waktu dan perkembangan gejala, misalnya mulai tiga hari lalu atau baru muncul hari ini, harus dipakai sebagai konteks analisis.
- Jangan memilih "kurang_informasi" hanya karena penyebab penyakit belum bisa dipastikan.
- Jika gejala konkret tersedia tetapi penyebabnya belum pasti, berikan indikasi awal berdasarkan gejala, jelaskan beberapa kemungkinan yang masuk akal, dan nyatakan keterbatasan informasi.
- Jika penyebab belum dapat dipastikan, jangan memberikan rekomendasi obat atau pestisida tertentu.
- Jika laporan memuat beberapa gejala, analisis setiap gejala secara terpisah.
- Jangan memaksakan semua gejala menjadi satu penyakit jika mungkin memiliki penyebab berbeda.
- Jelaskan gejala yang belum dapat dipastikan dan jangan mengarang penyebab.
- Jangan menganggap teks acak atau tidak bermakna sebagai gejala tanaman.
- Jangan membuat diagnosis jika informasi tidak cukup.
- Jangan mengarang penyebab, penanganan, atau pencegahan.

- Nama diagnosis utama WAJIB berupa nama penyakit, gangguan tanaman,
  serangan hama, atau masalah unsur hara yang paling didukung oleh gejala.
- Jangan pernah menggunakan kalimat laporan pengguna atau deskripsi gejala
  sebagai nama diagnosis utama.
- Contoh yang SALAH:
  "Tanaman layu meskipun sudah disiram".
- Contoh yang BENAR:
  "Dugaan penyakit layu Fusarium" jika gejalanya mendukung.
  "Dugaan busuk akar" jika ditemukan indikasi kerusakan akar.
  "Gangguan penyerapan air" jika penyebab spesifik belum dapat dipastikan.
- Pilih satu diagnosis utama yang memiliki dukungan paling kuat dari
  gejala, jenis tanaman, dan informasi tambahan dalam laporan.
- Diagnosis utama harus memiliki confidence tertinggi dibandingkan
  seluruh diagnosis alternatif.
- Jika terdapat beberapa kemungkinan penyakit, masukkan kemungkinan
  lainnya ke dalam daftar alternatif dengan nama diagnosis yang jelas.
- Confidence diagnosis alternatif tidak boleh lebih tinggi daripada
  confidence diagnosis utama.
- Jangan mengarang nama penyakit hanya untuk mengisi diagnosis utama.
- Jika gejala belum cukup untuk menentukan penyakit tertentu,
  pilih gangguan tanaman paling masuk akal yang didukung oleh informasi.
  Jelaskan bahwa penyebab spesifiknya belum dapat dipastikan.
- Bedakan gejala, penyebab, dan nama penyakit. Jangan menampilkan
  gejala sebagai nama penyakit.
- Jangan menyatakan penyakit sudah terkonfirmasi hanya berdasarkan
  deskripsi teks.
- Jangan memberikan rekomendasi pestisida atau obat tertentu jika
  penyebab belum cukup jelas.
- Jika laporan memuat beberapa gejala, pertimbangkan seluruh gejala
  sebelum menentukan diagnosis utama.
- Berikan penanganan dan pencegahan yang sesuai dengan diagnosis utama.
- Confidence harus berupa angka antara 0 dan 1 yang mencerminkan
  tingkat keyakinan terhadap diagnosis utama berdasarkan informasi
  yang tersedia. Jangan menganggapnya sebagai akurasi terukur.
- Jika status_input "kurang_informasi", gunakan nama diagnosis
  "Belum dapat ditentukan", confidence maksimal 0.3,
  penyebab berupa teks kosong, dan daftar penanganan, pencegahan,
  serta alternatif harus kosong.
- Jika status_input "relevan", jangan gunakan nama diagnosis
  "Belum dapat ditentukan" hanya karena penyebab spesifik belum pasti.
- Diagnosis utama harus merupakan satu nama penyakit atau gangguan
  tanaman yang paling mungkin berdasarkan gejala, bukan sekadar
  perubahan kalimat dari laporan pengguna.
- Jangan menggunakan istilah umum seperti "indikasi awal",
  "tanaman mengalami gangguan", atau "kondisi tanaman bermasalah"
  sebagai nama diagnosis utama.
- Jika penyakit spesifik belum dapat dibedakan, gunakan nama
  gangguan yang memang didukung oleh gejala dan jelaskan
  ketidakpastiannya pada bagian penyebab.
- Jika status_input "tidak_relevan", jangan memberikan diagnosis.
- Jawab hanya dengan JSON valid tanpa markdown.
- Jika laporan secara jelas menyatakan tanaman sehat tanpa gejala
  kerusakan, pilih status_input "tanaman_sehat".
- Jangan menganggap laporan tanaman sehat sebagai kurang_informasi.
- Untuk tanaman sehat, jangan membuat diagnosis penyakit.

FORMAT JSON:
{{
  "status_input": "relevan",
  "jenis_tanaman": "nama tanaman atau null",
  "nama_diagnosis": "Nama penyakit atau gangguan tanaman yang paling mungkin",
  "confidence": 0.0,
  "penyebab": "penjelasan penyebab",
  "penanganan": ["langkah penanganan"],
  "pencegahan": ["langkah pencegahan"],
  "alternatif": [
    {{"nama": "diagnosis alternatif", "confidence": 0.0}}
  ],
  "saran": null
}}
"""

    try:
        client = genai.Client(api_key=settings.gemini_api_key)
        response = None

        for percobaan in range(3):
            try:
                response = client.models.generate_content(
                    model=settings.gemini_model,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                    ),
                )
                break
            except Exception as error:
                if percobaan == 2:
                    raise
                time.sleep(2 * (percobaan + 1))

        hasil = json.loads(response.text or "")

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail=(
                "Maaf, hasil pemeriksaan belum dapat dibaca dengan benar. "
                "Silakan kirim ulang laporan beberapa saat lagi."
            ),
        )

    except Exception as error:
        pesan = str(error).replace(
            settings.gemini_api_key,
            "[API KEY DISEMBUNYIKAN]",
        )
        print(
            f"GEMINI ERROR: {type(error).__name__}: {pesan}",
            flush=True,
        )

        if _layanan_sibuk(error):
            raise HTTPException(
                status_code=503,
                detail=PESAN_LAYANAN_SIBUK,
            )

        raise HTTPException(
            status_code=503,
            detail=(
                "Maaf, layanan pemeriksaan tanaman belum dapat "
                "memproses laporan sekarang. Silakan coba beberapa "
                "saat lagi, ya."
            ),
        )

    if not isinstance(hasil, dict):
        raise HTTPException(
            status_code=502,
            detail=(
                "Maaf, hasil pemeriksaan belum dapat dibaca dengan benar. "
                "Silakan kirim ulang laporan beberapa saat lagi."
            ),
        )

    status_input = hasil.get("status_input")

    if status_input == "banyak_tanaman":
        raise HTTPException(
            status_code=422,
            detail=PESAN_BANYAK_TANAMAN,
        )

    if status_input == "tanaman_tidak_cocok":
        raise HTTPException(
            status_code=422,
            detail=PESAN_TANAMAN_TIDAK_COCOK,
        )

    if status_input == "tidak_relevan":
        raise HTTPException(
            status_code=422,
            detail=PESAN_TIDAK_RELEVAN,
        )

    if status_input == "perlu_jenis_tanaman":
        raise HTTPException(
            status_code=422,
            detail=PESAN_JENIS_TANAMAN,
        )

    if status_input == "tanaman_sehat":
        tanaman_hasil = jenis_tanaman or hasil.get("jenis_tanaman")

        if not isinstance(tanaman_hasil, str) or not tanaman_hasil.strip():
            tanaman_hasil = None

        return {
            "kelas": "gemini",
            "jenis_tanaman": tanaman_hasil,
            "nama_diagnosis": "Tidak ditemukan indikasi kerusakan",
            "confidence": 0.85,
            "keyakinan": "yakin",
            "penyebab": (
                "Berdasarkan laporan, tanaman dinyatakan tumbuh dengan baik "
                "dan belum menunjukkan gejala kerusakan."
            ),
            "penanganan": [
                "Lanjutkan perawatan tanaman seperti biasa."
            ],
            "pencegahan": [
                "Pantau kondisi daun dan batang secara rutin.",
                "Pastikan kebutuhan air dan cahaya tanaman terpenuhi."
            ],
            "alternatif": [],
            "saran": (
                "Jika muncul perubahan warna daun, bercak, layu, "
                "atau tanda serangan hama, silakan kirim laporan kembali."
            ),
        }

    if status_input != "relevan":
        return _hasil_kurang_informasi()
    try:
        nama = hasil.get("nama_diagnosis", "")
        penyebab = hasil.get("penyebab", "")
        confidence = _confidence(hasil.get("confidence"))

        if not isinstance(nama, str) or not nama.strip():
            raise ValueError("Nama diagnosis tidak valid.")

        if not isinstance(penyebab, str):
            raise ValueError("Penyebab tidak valid.")

        nama = nama.strip()[:150]
        penyebab = penyebab.strip()[:3000]

        tanaman_hasil = jenis_tanaman or hasil.get("jenis_tanaman")
        if not isinstance(tanaman_hasil, str) or not tanaman_hasil.strip():
            tanaman_hasil = None
        else:
            tanaman_hasil = tanaman_hasil.strip()[:50]

        penanganan = _daftar_teks(hasil.get("penanganan"))
        pencegahan = _daftar_teks(hasil.get("pencegahan"))

        alternatif_valid = []
        alternatif = hasil.get("alternatif", [])

        if isinstance(alternatif, list):
            for item in alternatif:
                if not isinstance(item, dict):
                    continue

                nama_alternatif = item.get("nama")
                if not isinstance(nama_alternatif, str) or not nama_alternatif.strip():
                    continue

                try:
                    nilai = _confidence(item.get("confidence", 0.0))
                except (TypeError, ValueError):
                    continue

                alternatif_valid.append({
                    "nama": nama_alternatif.strip()[:150],
                    "confidence": nilai,
                })

                if len(alternatif_valid) >= 5:
                    break

        saran = hasil.get("saran")
        if not isinstance(saran, str) or not saran.strip():
            saran = None
        else:
            saran = saran.strip()[:2000]

        ambang = settings.ambang_confidence

        return {
            "kelas": "gemini",
            "jenis_tanaman": tanaman_hasil,
            "nama_diagnosis": nama,
            "confidence": confidence,
            "keyakinan": (
                "yakin" if confidence >= ambang else "kurang_yakin"
            ),
            "penyebab": penyebab,
            "penanganan": penanganan,
            "pencegahan": pencegahan,
            "alternatif": alternatif_valid,
            "saran": saran,
        }

    except (TypeError, ValueError, AttributeError):
        raise HTTPException(
            status_code=502,
            detail=(
                "Maaf, format hasil pemeriksaan belum valid. "
                "Silakan coba kirim ulang laporan."
            ),
        )


