"""Informasi penyebab, penanganan, dan pencegahan untuk tiap hasil diagnosis.

Saran bersifat umum dan hati-hati. Untuk dosis dan jenis pestisida, petani sebaiknya
mengikuti petunjuk pada kemasan atau bertanya ke penyuluh pertanian setempat.
"""

PENANGANAN = {
    "hama_ulat": {
        "nama": "Serangan ulat pemakan daun/buah",
        "penyebab": "Ulat (misalnya ulat grayak atau ulat buah) memakan daun, pucuk, atau buah.",
        "penanganan": [
            "Ambil ulat dengan tangan, terutama pagi atau sore hari, lalu musnahkan.",
            "Buang daun atau buah yang sudah terserang berat dan jauhkan dari kebun.",
            "Semprot pestisida nabati (misalnya ekstrak bawang putih atau daun mimba) pada sore hari.",
            "Jika serangan meluas, gunakan insektisida yang sesuai tanaman dan ikuti aturan pada kemasan.",
        ],
        "pencegahan": [
            "Periksa bagian bawah daun secara rutin, terutama saat tanaman masih muda.",
            "Bersihkan gulma di sekitar bedengan karena sering menjadi tempat ulat bersembunyi.",
            "Lakukan rotasi tanaman setiap musim tanam.",
        ],
    },
    "kutu_daun": {
        "nama": "Serangan hama penghisap (kutu daun, kutu kebul, tungau, thrips)",
        "penyebab": "Serangga kecil menghisap cairan daun dan pucuk sehingga daun keriting dan melemah.",
        "penanganan": [
            "Semprot air bertekanan sedang atau larutan sabun cair encer pada bagian bawah daun.",
            "Pangkas bagian tanaman yang sangat padat kutu dan buang jauh dari kebun.",
            "Gunakan pestisida nabati secara berkala, ulangi setiap beberapa hari sesuai kebutuhan.",
            "Pada serangan berat, gunakan insektisida yang sesuai dan ikuti petunjuk kemasan.",
        ],
        "pencegahan": [
            "Kendalikan semut di sekitar tanaman karena semut ikut menyebarkan kutu.",
            "Pasang perangkap kuning untuk kutu kebul dan thrips.",
            "Hindari pemupukan nitrogen berlebihan yang membuat pucuk terlalu lunak.",
        ],
    },
    "layu_bakteri": {
        "nama": "Layu bakteri atau layu fusarium",
        "penyebab": "Bakteri atau jamur di dalam tanah menyumbat pembuluh batang sehingga tanaman layu walau tanah basah.",
        "penanganan": [
            "Cabut dan musnahkan tanaman yang layu beserta tanah di sekitar akarnya, jangan dibuang di kebun.",
            "Hentikan penyiraman berlebih dan perbaiki saluran air agar tidak tergenang.",
            "Bersihkan alat (cangkul, gunting) dengan air panas atau desinfektan setelah dipakai pada tanaman sakit.",
            "Tanah yang sudah terserang sebaiknya diistirahatkan atau ditanami tanaman dari famili berbeda.",
        ],
        "pencegahan": [
            "Gunakan bibit sehat dan rotasi tanaman dengan jenis non-terung-terungan (bukan cabai, tomat, terong).",
            "Buat bedengan yang tinggi dengan drainase baik.",
            "Beri bahan organik atau kompos matang untuk memperbaiki tanah.",
        ],
    },
    "bercak_daun": {
        "nama": "Bercak daun (jamur atau bakteri)",
        "penyebab": "Jamur atau bakteri berkembang pada daun yang lembap, terutama saat musim hujan dan tanaman terlalu rapat.",
        "penanganan": [
            "Petik dan musnahkan daun yang bercak parah, jangan dikomposkan.",
            "Kurangi kelembapan: atur jarak tanam dan siram pada pagi hari, jangan membasahi daun.",
            "Gunakan fungisida yang sesuai dan ikuti aturan pada kemasan jika bercak terus meluas.",
        ],
        "pencegahan": [
            "Jaga jarak tanam agar sirkulasi udara baik.",
            "Bersihkan sisa tanaman dari musim sebelumnya.",
            "Lakukan rotasi tanaman dan gunakan bibit yang sehat.",
        ],
    },
    "embun_tepung": {
        "nama": "Embun tepung (powdery mildew)",
        "penyebab": "Jamur membentuk lapisan putih seperti tepung di permukaan daun, sering pada cuaca lembap dan malam dingin.",
        "penanganan": [
            "Pangkas daun yang tertutup lapisan putih dan buang jauh dari kebun.",
            "Semprot larutan bikarbonat encer atau fungisida yang sesuai tanaman, ikuti aturan kemasan.",
            "Kurangi kelembapan di sekitar tanaman dengan mengatur jarak dan penyiraman.",
        ],
        "pencegahan": [
            "Beri jarak tanam yang cukup dan pastikan tanaman mendapat sinar matahari.",
            "Hindari pemupukan nitrogen berlebihan.",
            "Periksa daun secara rutin pada masa pancaroba.",
        ],
    },
    "busuk_akar": {
        "nama": "Busuk akar atau pangkal batang (tanah terlalu basah)",
        "penyebab": "Tanah tergenang atau terlalu sering disiram sehingga akar kekurangan udara dan diserang jamur tanah.",
        "penanganan": [
            "Perbaiki drainase: buat parit di sela bedengan agar air tidak menggenang.",
            "Kurangi frekuensi penyiraman dan biarkan permukaan tanah mengering di antara penyiraman.",
            "Cabut tanaman yang akarnya sudah hitam dan lembek, lalu buang jauh dari kebun.",
            "Beri kompos atau bahan organik dan tambahkan pasir jika tanah terlalu liat.",
        ],
        "pencegahan": [
            "Buat bedengan lebih tinggi pada musim hujan.",
            "Jangan menanam di lahan yang sering tergenang.",
            "Gunakan media tanam yang gembur.",
        ],
    },
    "kekurangan_nutrisi": {
        "nama": "Kekurangan unsur hara",
        "penyebab": "Tanah miskin unsur hara atau pemupukan kurang seimbang sehingga daun menguning dan tumbuh lambat.",
        "penanganan": [
            "Beri pupuk dasar organik (kompos atau pupuk kandang matang) di sekitar tanaman.",
            "Tambahkan pupuk majemuk sesuai anjuran kemasan; jangan berlebihan karena bisa membakar akar.",
            "Daun menguning dari bagian bawah biasanya menandakan kurang nitrogen; ujung daun cokelat bisa kurang kalium.",
            "Jika ragu, periksakan tanah ke penyuluh atau dinas pertanian setempat.",
        ],
        "pencegahan": [
            "Pupuk secara berkala sesuai umur tanaman.",
            "Perbaiki tanah dengan bahan organik setiap musim tanam.",
            "Catat jadwal pemupukan agar tidak terlewat.",
        ],
    },
    "virus_keriting": {
        "nama": "Penyakit virus (keriting, kuning, atau mosaik)",
        "penyebab": "Virus yang umumnya dibawa serangga seperti kutu kebul atau kutu daun; tanaman tidak bisa disembuhkan.",
        "penanganan": [
            "Cabut dan musnahkan tanaman yang bergejala agar tidak menular, jangan dikomposkan.",
            "Kendalikan serangga pembawa (kutu kebul, kutu daun, thrips) di sekitar bedengan.",
            "Cuci tangan dan alat setelah menyentuh tanaman sakit.",
        ],
        "pencegahan": [
            "Gunakan bibit sehat dan, bila memungkinkan, varietas yang lebih tahan.",
            "Pasang perangkap kuning dan bersihkan gulma inang.",
            "Pisahkan persemaian dari lahan tanam.",
        ],
    },
    "busuk_buah": {
        "nama": "Busuk buah atau antraknosa",
        "penyebab": "Jamur menyerang buah, terutama saat lembap atau buah menyentuh tanah dan terkena percikan air.",
        "penanganan": [
            "Petik dan musnahkan buah yang sudah busuk atau bercak, jangan dibiarkan di kebun.",
            "Panen buah yang sudah matang tepat waktu dan jangan menumpuk dalam keadaan basah.",
            "Gunakan fungisida yang sesuai jika serangan meluas dan ikuti aturan kemasan.",
        ],
        "pencegahan": [
            "Gunakan mulsa agar buah tidak langsung menyentuh tanah.",
            "Atur jarak tanam dan penyiraman agar tidak lembap berlebihan.",
            "Lakukan rotasi tanaman dan bersihkan sisa buah musim sebelumnya.",
        ],
    },
    "cekaman_kekeringan": {
        "nama": "Cekaman kekeringan atau panas berlebih",
        "penyebab": "Tanaman kekurangan air atau terlalu panas, sering terjadi pada musim kemarau, terutama di tanah berpasir.",
        "penanganan": [
            "Siram pada pagi atau sore hari hingga tanah lembap di sekitar akar.",
            "Pasang mulsa jerami atau plastik untuk menahan penguapan.",
            "Beri naungan sementara (paranet) saat cuaca sangat terik.",
            "Tambahkan bahan organik agar tanah lebih lama menahan air.",
        ],
        "pencegahan": [
            "Pantau perkiraan cuaca dan siapkan sumber air sebelum kemarau.",
            "Atur waktu tanam agar tidak bertepatan dengan puncak kemarau.",
            "Pilih jenis sayur yang lebih tahan kering pada musim kemarau.",
        ],
    },
    "sehat": {
        "nama": "Tanaman tampak sehat",
        "penyebab": "Tidak ditemukan tanda kerusakan yang jelas pada foto.",
        "penanganan": ["Lanjutkan perawatan seperti biasa dan tetap pantau tanaman secara rutin."],
        "pencegahan": [
            "Siram dan pupuk sesuai kebutuhan tanaman.",
            "Periksa daun bagian bawah secara berkala untuk mendeteksi hama sejak dini.",
        ],
    },
}

UMUM = {
    "penyebab": "Penyebab pastinya belum bisa dipastikan dari hasil ini.",
    "penanganan": [
        "Pisahkan atau tandai tanaman yang bergejala dan pantau perkembangannya beberapa hari.",
        "Tanyakan ke penyuluh pertanian atau petani berpengalaman di sekitar Anda sebelum memakai pestisida.",
    ],
    "pencegahan": [
        "Jaga kebersihan kebun dan sisa tanaman.",
        "Atur drainase dan jarak tanam agar tidak terlalu lembap.",
    ],
}

# Kata kunci untuk memetakan nama kelas dari dataset foto (mis. PlantVillage) ke kelas di atas
_KATA_KUNCI = [
    (("healthy", "sehat"), "sehat"),
    (("powdery", "mildew", "embun"), "embun_tepung"),
    (("virus", "mosaic", "curl", "mosaik", "keriting"), "virus_keriting"),
    (("wilt", "layu"), "layu_bakteri"),
    (("mite", "aphid", "thrips", "kutu", "whitefly"), "kutu_daun"),
    (("worm", "caterpillar", "ulat", "borer"), "hama_ulat"),
    (("rot", "busuk", "anthracnose", "antraknosa"), "busuk_buah"),
    (("blight", "spot", "bercak", "mold", "rust", "scab"), "bercak_daun"),
]


def kunci_dari_label(label: str) -> str | None:
    """Cari kelas penanganan yang cocok dengan nama kelas (dari model foto atau teks)."""
    teks = label.strip().lower()
    if teks in PENANGANAN:
        return teks
    for kata, kunci in _KATA_KUNCI:
        if any(k in teks for k in kata):
            return kunci
    return None


def info_dari_label(label: str) -> dict:
    """Mengembalikan nama tampilan, penyebab, penanganan, pencegahan untuk sebuah label."""
    kunci = kunci_dari_label(label)
    if kunci:
        info = PENANGANAN[kunci]
        # Nama dari dataset foto sering lebih spesifik (mis. Tomato Late blight); pakai itu bila ada
        nama = info["nama"] if kunci == label.strip().lower() else _rapikan(label) + f" ({info['nama']})"
        return {"nama": nama, **{k: info[k] for k in ("penyebab", "penanganan", "pencegahan")}}
    return {"nama": _rapikan(label), **UMUM}


def _rapikan(label: str) -> str:
    teks = label.replace("___", " - ").replace("_", " ")
    return " ".join(teks.split())

# ============================================================
# PENAMBAHAN PENANGANAN NLP V2 DAN PEMETAAN CNN SPESIFIK
# ============================================================

_TAMBAHAN_PENANGANAN_V2 = {
    "kutu_kebul": {
        "nama": "Serangan Kutu Kebul",
        "penyebab": "Serangga kutu kebul mengisap cairan tanaman dan dapat menularkan virus.",
        "penanganan": [
            "Periksa bagian bawah daun dan pangkas bagian yang terserang berat.",
            "Bersihkan gulma yang dapat menjadi tempat berkembangnya kutu kebul.",
            "Gunakan perangkap kuning dan kendalikan serangan sesuai rekomendasi penyuluh.",
        ],
        "pencegahan": [
            "Pantau bagian bawah daun secara rutin.",
            "Gunakan bibit sehat dan bersihkan gulma di sekitar kebun.",
        ],
    },
    "thrips": {
        "nama": "Serangan Thrips",
        "penyebab": "Thrips mengisap cairan jaringan daun, pucuk, dan bunga.",
        "penanganan": [
            "Buang bagian tanaman yang rusak berat.",
            "Gunakan perangkap lengket berwarna sesuai rekomendasi setempat.",
            "Kendalikan populasi thrips berdasarkan hasil pemantauan.",
        ],
        "pencegahan": [
            "Bersihkan gulma dan sisa tanaman.",
            "Periksa pucuk dan bunga secara rutin.",
        ],
    },
    "tungau": {
        "nama": "Serangan Tungau",
        "penyebab": "Tungau merusak jaringan daun dengan mengisap cairan tanaman.",
        "penanganan": [
            "Periksa bagian bawah daun menggunakan kaca pembesar bila tersedia.",
            "Pangkas daun yang rusak berat.",
            "Gunakan pengendalian tungau yang sesuai dengan rekomendasi penyuluh.",
        ],
        "pencegahan": [
            "Pantau daun saat cuaca panas dan kering.",
            "Jaga kebersihan kebun dan hindari penggunaan pestisida secara sembarangan.",
        ],
    },
    "pengorok_daun": {
        "nama": "Serangan Pengorok Daun",
        "penyebab": "Larva serangga hidup di dalam jaringan daun dan membentuk lorong korokan.",
        "penanganan": [
            "Petik dan musnahkan daun yang memiliki korokan berat.",
            "Pantau kemunculan lalat dewasa dan kerusakan daun muda.",
            "Gunakan pengendalian sesuai rekomendasi penyuluh jika serangan meluas.",
        ],
        "pencegahan": [
            "Bersihkan sisa daun terserang.",
            "Lakukan pemantauan tanaman secara rutin.",
        ],
    },
    "penggerek_tanaman": {
        "nama": "Serangan Penggerek Tanaman",
        "penyebab": "Larva serangga menggerek batang, pucuk, atau buah sehingga jaringan tanaman rusak.",
        "penanganan": [
            "Potong bagian tanaman yang terserang berat jika memungkinkan.",
            "Kumpulkan dan musnahkan bagian tanaman yang mengandung larva.",
            "Identifikasi jenis penggerek sebelum menentukan pengendalian.",
        ],
        "pencegahan": [
            "Bersihkan sisa tanaman setelah panen.",
            "Pantau lubang gerekan dan kotoran pada batang atau buah.",
        ],
    },
    "layu_fusarium": {
        "nama": "Layu Fusarium",
        "penyebab": "Penyakit disebabkan jamur Fusarium yang mengganggu jaringan pembuluh tanaman.",
        "penanganan": [
            "Cabut dan musnahkan tanaman yang terserang berat.",
            "Hindari memindahkan tanah dari area terinfeksi ke area sehat.",
            "Perbaiki drainase dan konsultasikan pilihan varietas tahan kepada penyuluh.",
        ],
        "pencegahan": [
            "Gunakan benih atau bibit sehat.",
            "Lakukan rotasi dengan tanaman bukan inang bila memungkinkan.",
            "Bersihkan alat setelah digunakan pada tanaman sakit.",
        ],
    },
    "layu_verticillium": {
        "nama": "Layu Verticillium",
        "penyebab": "Jamur Verticillium menginfeksi jaringan pembuluh dan menghambat aliran air.",
        "penanganan": [
            "Singkirkan tanaman yang terinfeksi berat.",
            "Hindari memindahkan tanah dari area terserang.",
            "Konsultasikan tanaman alternatif atau varietas tahan kepada penyuluh.",
        ],
        "pencegahan": [
            "Gunakan bibit sehat.",
            "Lakukan rotasi tanaman dengan jenis bukan inang.",
            "Jaga kebersihan alat dan lahan.",
        ],
    },
    "hawar_daun": {
        "nama": "Hawar Daun",
        "penyebab": "Hawar daun dapat disebabkan patogen berbeda, termasuk jamur atau bakteri, bergantung pada tanaman dan gejalanya.",
        "penanganan": [
            "Buang bagian daun yang rusak berat.",
            "Hindari penyiraman yang membasahi daun secara berlebihan.",
            "Identifikasi penyebab sebelum menggunakan fungisida atau bakterisida.",
        ],
        "pencegahan": [
            "Atur jarak tanam dan sirkulasi udara.",
            "Bersihkan sisa tanaman sakit.",
            "Gunakan benih sehat.",
        ],
    },
    "embun_bulu": {
        "nama": "Embun Bulu",
        "penyebab": "Penyakit disebabkan organisme mirip jamur yang berkembang pada kondisi lembap.",
        "penanganan": [
            "Buang daun yang terserang berat.",
            "Kurangi kelembapan berlebih dan hindari penyiraman dari atas.",
            "Gunakan fungisida yang terdaftar untuk penyakit tersebut sesuai petunjuk label.",
        ],
        "pencegahan": [
            "Berikan jarak tanam yang cukup.",
            "Perbaiki sirkulasi udara dan drainase.",
            "Pantau daun terutama saat cuaca lembap.",
        ],
    },
    "hawar_bakteri": {
        "nama": "Hawar Bakteri",
        "penyebab": "Bakteri menyerang jaringan tanaman dan dapat menyebabkan bercak basah hingga jaringan mengering.",
        "penanganan": [
            "Buang bagian tanaman yang terinfeksi berat.",
            "Hindari menyentuh tanaman sehat setelah memegang tanaman sakit tanpa membersihkan tangan.",
            "Bersihkan alat pertanian dan konsultasikan pengendalian kepada penyuluh.",
        ],
        "pencegahan": [
            "Gunakan benih sehat.",
            "Hindari pekerjaan saat tanaman basah.",
            "Jaga kebersihan lahan dan alat.",
        ],
    },
    "blas_padi": {
        "nama": "Penyakit Blas Padi",
        "penyebab": "Penyakit blas disebabkan jamur Pyricularia yang dapat menyerang daun dan leher malai padi.",
        "penanganan": [
            "Pantau perkembangan bercak pada daun dan leher malai.",
            "Atur pemupukan nitrogen agar tidak berlebihan.",
            "Konsultasikan varietas dan fungisida yang sesuai kepada penyuluh.",
        ],
        "pencegahan": [
            "Gunakan benih sehat dan varietas tahan.",
            "Lakukan pengelolaan air dan pemupukan secara seimbang.",
            "Bersihkan sisa tanaman terinfeksi.",
        ],
    },
    "bercak_cokelat_padi": {
        "nama": "Bercak Cokelat Padi",
        "penyebab": "Penyakit bercak cokelat padi umumnya disebabkan jamur Bipolaris oryzae.",
        "penanganan": [
            "Periksa kondisi tanaman dan kesuburan lahan.",
            "Perbaiki pemupukan berdasarkan kebutuhan tanaman.",
            "Gunakan benih sehat dan konsultasikan pengendalian kepada penyuluh.",
        ],
        "pencegahan": [
            "Gunakan benih berkualitas dan sehat.",
            "Jaga keseimbangan unsur hara.",
            "Bersihkan sisa tanaman yang terinfeksi.",
        ],
    },
    "hawar_pelepah_padi": {
        "nama": "Hawar Pelepah Padi",
        "penyebab": "Penyakit disebabkan jamur Rhizoctonia solani yang menyerang pelepah padi.",
        "penanganan": [
            "Pantau bercak pada pelepah bagian bawah.",
            "Hindari jarak tanam terlalu rapat.",
            "Konsultasikan pengendalian yang sesuai kepada penyuluh.",
        ],
        "pencegahan": [
            "Atur jarak tanam dan pemupukan nitrogen.",
            "Jaga kebersihan lahan.",
            "Kelola air sawah dengan baik.",
        ],
    },
    "antraknosa": {
        "nama": "Antraknosa atau Patek",
        "penyebab": "Penyakit disebabkan jamur Colletotrichum yang dapat menyerang buah dan bagian tanaman lainnya.",
        "penanganan": [
            "Petik dan musnahkan buah yang menunjukkan gejala.",
            "Hindari membiarkan buah sakit tertinggal di kebun.",
            "Gunakan fungisida terdaftar sesuai petunjuk label jika diperlukan.",
        ],
        "pencegahan": [
            "Gunakan benih sehat.",
            "Jaga sirkulasi udara dan hindari kelembapan berlebih.",
            "Bersihkan sisa buah dan lakukan rotasi tanaman.",
        ],
    },
    "akar_gada": {
        "nama": "Penyakit Akar Gada",
        "penyebab": "Penyakit akar gada pada kelompok kubis disebabkan Plasmodiophora brassicae.",
        "penanganan": [
            "Cabut tanaman yang terserang berat beserta bagian akar.",
            "Jangan memindahkan tanah dari area terinfeksi.",
            "Perbaiki drainase dan konsultasikan pengelolaan pH tanah kepada penyuluh.",
        ],
        "pencegahan": [
            "Lakukan rotasi dengan tanaman bukan keluarga kubis.",
            "Gunakan bibit sehat dan media tanam bersih.",
            "Bersihkan alat yang terkena tanah terinfeksi.",
        ],
    },
    "virus_mosaik": {
        "nama": "Virus Mosaik",
        "penyebab": "Infeksi virus menyebabkan pola belang hijau atau kuning pada daun dan dapat menyebar melalui vektor atau bahan tanam.",
        "penanganan": [
            "Cabut dan musnahkan tanaman yang terinfeksi berat.",
            "Kendalikan serangga vektor berdasarkan hasil pemantauan.",
            "Bersihkan tangan dan alat setelah menangani tanaman sakit.",
        ],
        "pencegahan": [
            "Gunakan benih atau bibit sehat.",
            "Bersihkan gulma inang dan pantau serangga vektor.",
            "Hindari mengambil bibit dari tanaman bergejala.",
        ],
    },
    "virus_keriting_kuning": {
        "nama": "Virus Keriting Kuning",
        "penyebab": "Infeksi virus keriting kuning sering ditularkan oleh kutu kebul.",
        "penanganan": [
            "Singkirkan tanaman yang terinfeksi berat.",
            "Pantau dan kendalikan kutu kebul sebagai serangga pembawa.",
            "Pisahkan bibit sehat dari tanaman bergejala.",
        ],
        "pencegahan": [
            "Gunakan bibit sehat dan varietas tahan jika tersedia.",
            "Pasang perangkap kuning untuk pemantauan kutu kebul.",
            "Bersihkan gulma inang di sekitar kebun.",
        ],
    },
}

PENANGANAN.update(_TAMBAHAN_PENANGANAN_V2)

# Pemetaan nama kelas CNN berdasarkan nama kelas yang spesifik.
# Tidak menggunakan pencocokan kata umum seperti "wilt" atau "spot".
_PEMETAAN_CNN_V2 = {
    "downy mildew": "embun_bulu",
    "powdery mildew": "embun_tepung",
    "fusarium wilt": "layu_fusarium",
    "verticillium wilt": "layu_verticillium",
    "bacterial wilt": "layu_bakteri",
    "mosaic virus": "virus_mosaik",
    "begomovirus": "virus_keriting_kuning",
    "curl virus": "virus_keriting_kuning",
    "yellow leaf curl virus": "virus_keriting_kuning",
    "nutrient deficiency": "kekurangan_nutrisi",
    "nutrition deficiency": "kekurangan_nutrisi",
    "angular leaf spot": "bercak_daun",
    "angular_leaf_spot": "bercak_daun",
    "bean rust": "bercak_daun",
    "bean_rust": "bercak_daun",
    "alternaria leaf blight": "hawar_daun",
    "alternaria_leaf_spot": "bercak_daun",
    "cercospora leaf spot": "bercak_daun",
    "cercospora spot": "bercak_daun",
    "bacterial spot": "hawar_bakteri",
    "white spot": "bercak_daun",
    "gummy stem blight": "hawar_daun",
    "early blight": "hawar_daun",
    "late blight": "hawar_daun",
    "gray leaf spot": "bercak_daun",
    "holcus leaf spot": "bercak_daun",
    "northern leaf blight": "hawar_daun",
    "leaf mold": "hawar_daun",
    "target spot": "bercak_daun",
    "septoria leaf spot": "bercak_daun",
    "brown spot": "bercak_cokelat_padi",
    "narrow brown leaf spot": "bercak_cokelat_padi",
    "bacterial blight": "hawar_bakteri",
    "bacterial leaf streak": "hawar_bakteri",
    "bacterial panicle blight": "hawar_bakteri",
    "blast": "blas_padi",
    "neck blast": "blas_padi",
    "sheath blight": "hawar_pelepah_padi",
    "club root": "akar_gada",
    "clubroot": "akar_gada",
    "anthracnose": "antraknosa",
    "shoot and fruit borer": "penggerek_tanaman",
    "leaf miner": "pengorok_daun",
    "spider mites": "tungau",
    "cabbage aphid colony": "kutu_daun",
    "fall armyworm": "hama_ulat",
    "grasshopper damage": "hama_ulat",
    "leaf beetle": "hama_ulat",
    "hispa": "hama_ulat",
    "dead heart": "penggerek_tanaman",
    "lethal necrosis": "virus_mosaik",
    "streak virus": "virus_mosaik",
    "ring spot": "bercak_daun",
    "black rot": "busuk_akar",
    "bacterial spot rot": "hawar_bakteri",
    "phomopsis fruit rot": "busuk_buah",
    "mit/ep pest damage": "penggerek_tanaman",
}

def _normalisasi_label_v2(label: str) -> str:
    return " ".join(
        str(label).strip().lower().replace("_", " ").split()
    )


def kunci_dari_label(label: str) -> str | None:
    """Memetakan label NLP atau kelas CNN ke kategori penanganan."""
    teks_asli = str(label).strip().lower()

    # Kategori NLP dikenali secara langsung.
    if teks_asli in PENANGANAN:
        return teks_asli

    # Nama kelas CNN dicocokkan secara spesifik.
    teks_normal = _normalisasi_label_v2(label)
    if teks_normal in _PEMETAAN_CNN_V2:
        return _PEMETAAN_CNN_V2[teks_normal]

    # Alias kategori NLP versi 2.
    if teks_normal in PENANGANAN:
        return teks_normal

    # Label tidak dikenal tidak dipaksakan ke penyakit lain.
    return None


def info_dari_label(label: str) -> dict:
    """Mengembalikan informasi penanganan sesuai kategori yang cocok."""
    kunci = kunci_dari_label(label)

    if kunci:
        info = PENANGANAN[kunci]
        nama_label = str(label).strip().lower()

        if nama_label == kunci:
            nama = info["nama"]
        else:
            nama = _rapikan(str(label))

        return {
            "nama": nama,
            "penyebab": info["penyebab"],
            "penanganan": info["penanganan"],
            "pencegahan": info["pencegahan"],
        }

    return {
        "nama": _rapikan(str(label)),
        **UMUM,
    }

# Tambahan penanganan untuk hama yang belum memiliki kategori khusus.
PENANGANAN["hama_lain"] = {
    "nama": "Serangan Hama Lain",
    "penyebab": "Kerusakan akibat serangga atau organisme pengganggu tanaman yang belum teridentifikasi secara spesifik.",
    "penanganan": [
        "Periksa bagian tanaman yang mengalami kerusakan.",
        "Amati bentuk dan jenis hama sebelum menentukan pengendalian.",
        "Gunakan pengendalian yang sesuai dengan jenis hama yang ditemukan."
    ],
    "pencegahan": [
        "Periksa tanaman secara rutin.",
        "Jaga kebersihan area kebun.",
        "Pantau perkembangan populasi hama."
    ],
}

# Pemetaan tambahan untuk label CNN.
_PEMETAAN_CNN_V2.update({
    "healthy": "sehat",
    "healthy leaf": "sehat",
    "no disease": "sehat",
    "common rust": "bercak_daun",
    "holcus leaf spot": "bercak_daun",
    "leaf scald": "hawar_daun",
    "smut": "hawar_daun",
    "tungro": "virus_mosaik",
    "grasshopper damage": "hama_lain",
    "leaf beetle": "hama_lain",
    "mit/ep pest damage": "hama_lain",
})
_PEMETAAN_CNN_V2.update({
    "tungro": "virus_keriting_kuning",
    "black rot": "hawar_bakteri",
    "grasshopper damage": "hama_lain",
    "leaf beetle": "hama_lain",
    "mit/ep pest damage": "hama_lain",
})
