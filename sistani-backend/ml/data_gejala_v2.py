"""Dataset gejala NLP SISTANI versi 2.
Berisi 27 kategori diagnosis dengan contoh kalimat bahasa sehari-hari.
Dataset ini merupakan data awal dan perlu divalidasi setelah asistensi.
"""

GEJALA_V2 = {
    # 1. HAMA ULAT
    "hama_ulat": [
        "daun berlubang besar dan ada ulat hijau di bawahnya",
        "daun habis dimakan ulat sampai tersisa tulang daunnya",
        "ada kotoran hitam kecil dan ulat di pucuk tanaman",
        "buah berlubang karena dimasuki ulat",
        "daun muda rusak dan terlihat bekas gigitan serangga",
    ],

    # 2. KUTU DAUN
    "kutu_daun": [
        "banyak kutu kecil hijau bergerombol di pucuk daun",
        "daun keriting dan lengket karena kutu daun",
        "ada semut mengerumuni tanaman dan daun terasa lengket",
        "serangga kecil menghisap cairan pada daun muda",
        "pucuk tanaman dipenuhi kutu berwarna hijau atau hitam",
    ],

    # 3. KUTU KEBUL
    "kutu_kebul": [
        "serangga putih kecil beterbangan ketika daun disentuh",
        "bagian bawah daun dipenuhi kutu putih kecil",
        "daun menguning dan ada serangga putih seperti kapas",
        "banyak kutu putih menempel di bawah permukaan daun",
        "tanaman dikerumuni serangga putih yang terbang saat digoyang",
    ],

    # 4. THRIPS
    "thrips": [
        "daun muda tampak keperakan seperti terserang goresan",
        "pucuk daun keriting dan ada serangga kecil memanjang",
        "bunga rusak dan berwarna kecokelatan karena thrips",
        "daun memiliki bercak keperakan dan titik hitam kecil",
        "permukaan daun seperti tergores dan pertumbuhan pucuk terganggu",
    ],

    # 5. TUNGAU
    "tungau": [
        "daun berbintik kuning halus dan ada jaring tipis di bawahnya",
        "daun mengering dan terlihat tungau kecil seperti titik merah",
        "permukaan daun berbintik pucat akibat tungau",
        "daun menggulung dan terdapat jaring halus pada bagian bawah",
        "tanaman tampak kusam dengan banyak titik kuning pada daun",
    ],

    # 6. PENGOROK DAUN
    "pengorok_daun": [
        "daun memiliki garis putih berkelok seperti lorong",
        "terlihat jalur berwarna putih di dalam jaringan daun",
        "daun berlubang kecil dan ada bekas korokan memanjang",
        "ada garis berkelok transparan pada permukaan daun",
        "bagian dalam daun seperti dimakan dan membentuk terowongan",
    ],

    # 7. PENGGEREK TANAMAN
    "penggerek_tanaman": [
        "batang berlubang dan ada kotoran seperti serbuk di dekat lubang",
        "pucuk tanaman layu karena batang bagian dalam digerek",
        "buah memiliki lubang dan ditemukan ulat di dalamnya",
        "batang tanaman berlubang akibat serangan penggerek",
        "bagian dalam batang rusak dan tanaman mudah patah",
    ],

    # 8. LAYU BAKTERI
    "layu_bakteri": [
        "tanaman tiba-tiba layu padahal tanah masih basah",
        "batang dipotong lalu direndam air mengeluarkan lendir putih",
        "seluruh tanaman layu dan tidak segar kembali setelah disiram",
        "pembuluh batang mengeluarkan cairan keruh seperti susu",
        "tanaman cabai layu mendadak dan menyebar ke tanaman sebelah",
    ],

    # 9. LAYU FUSARIUM
    "layu_fusarium": [
        "daun bagian bawah menguning lalu tanaman layu perlahan",
        "batang tomat bagian dalam berwarna cokelat dan tanaman layu",
        "tanaman layu dari satu sisi meskipun tanah cukup air",
        "pembuluh batang berubah cokelat dan daun menguning bertahap",
        "tanaman semakin layu dari daun tua sampai akhirnya mati",
    ],

    # 10. LAYU VERTICILLIUM
    "layu_verticillium": [
        "daun menguning pada satu sisi tanaman lalu menjadi layu",
        "daun bagian bawah layu dan perubahan warna menjalar ke atas",
        "tanaman terong layu perlahan dengan pembuluh batang kecokelatan",
        "sebagian cabang layu sedangkan cabang lain masih terlihat segar",
        "daun menguning di antara tulang daun kemudian tanaman melemah",
    ],

    # 11. BERCAK DAUN
    "bercak_daun": [
        "daun muncul bercak cokelat bulat dengan lingkaran kuning",
        "bintik hitam pada daun semakin melebar dan daun rontok",
        "daun memiliki bercak kecil cokelat dengan bagian tengah kering",
        "bercak cokelat menyatu hingga sebagian daun mengering",
        "daun dipenuhi noda hitam setelah beberapa hari hujan",
    ],

    # 12. HAWAR DAUN
    "hawar_daun": [
        "daun tampak terbakar dari tepi dan mengering dengan cepat",
        "bercak basah melebar lalu membuat sebagian besar daun mati",
        "ujung daun mengering dan kerusakan menjalar ke pangkal",
        "daun memiliki bercak besar berwarna cokelat seperti terbakar",
        "daun mengering luas setelah muncul bercak gelap",
    ],

    # 13. EMBUN TEPUNG
    "embun_tepung": [
        "permukaan daun tertutup serbuk putih seperti tepung",
        "ada lapisan putih berbubuk di atas daun yang bisa diusap",
        "daun timun seperti ditaburi tepung putih",
        "serbuk putih menyebar pada daun dan membuatnya menguning",
        "daun muda tertutup jamur putih dan pertumbuhan terhambat",
    ],

    # 14. EMBUN BULU
    "embun_bulu": [
        "bagian bawah daun terdapat lapisan jamur abu-abu keunguan",
        "daun memiliki bercak kuning di atas dan jamur halus di bawah",
        "daun timun menguning di antara tulang daun saat cuaca lembap",
        "bercak kuning bersudut mengikuti tulang daun dan bagian bawah berjamur",
        "daun labu memiliki bercak kuning dan lapisan keabu-abuan di bawahnya",
    ],

    # 15. HAWAR BAKTERI
    "hawar_bakteri": [
        "daun memiliki bercak berair yang kemudian berubah kecokelatan",
        "ujung daun menguning lalu mengering akibat serangan bakteri",
        "bercak basah pada daun menyebar mengikuti tulang daun",
        "daun padi menguning dari ujung dan mengering memanjang",
        "daun tampak seperti terbakar dan mengeluarkan cairan dari bercak",
    ],

    # 16. BLAS PADI
    "blas_padi": [
        "daun padi memiliki bercak berbentuk belah ketupat dengan tengah abu-abu",
        "bercak pada daun padi berbentuk seperti mata dengan tepi cokelat",
        "leher malai padi menghitam sehingga bulir menjadi hampa",
        "tanaman padi memiliki bercak lonjong dengan ujung meruncing",
        "malai padi mengering karena bagian lehernya terserang penyakit",
    ],

    # 17. BERCAK COKELAT PADI
    "bercak_cokelat_padi": [
        "daun padi dipenuhi bercak cokelat kecil berbentuk bulat",
        "bercak cokelat pada daun padi memiliki bagian tengah keabu-abuan",
        "daun dan bulir padi muncul bintik cokelat akibat penyakit",
        "tanaman padi memiliki banyak noda cokelat pada permukaan daun",
        "bercak kecil cokelat menyebar di daun padi hingga mengering",
    ],

    # 18. HAWAR PELEPAH PADI
    "hawar_pelepah_padi": [
        "pelepah daun padi memiliki bercak oval berwarna kehijauan dan cokelat",
        "bagian pelepah dekat permukaan air membusuk dan menyebar ke atas",
        "batang padi bagian pelepah memiliki bercak seperti luka",
        "daun padi mengering karena penyakit menyebar dari pelepah",
        "bercak pada pelepah padi membesar dan menyatu",
    ],

    # 19. ANTRAKNOSA
    "antraknosa": [
        "buah cabai memiliki bercak cekung berwarna hitam dan melingkar",
        "buah muncul bercak cokelat cekung dengan titik hitam di tengah",
        "buah membusuk dan memiliki bintik-bintik hitam seperti lingkaran",
        "bercak cekung berwarna jingga muncul pada permukaan buah",
        "buah cabai mengering karena patek atau antraknosa",
    ],

    # 20. BUSUK AKAR DAN PANGKAL BATANG
    "busuk_akar": [
        "akar berwarna hitam lembek dan berbau busuk",
        "pangkal batang basah kecokelatan dan tanaman mudah roboh",
        "tanaman layu dengan akar yang membusuk karena tanah becek",
        "akar mudah putus saat dicabut dan berwarna cokelat kehitaman",
        "pangkal batang menghitam dan tanaman menguning dari bawah",
    ],

    # 21. BUSUK BUAH
    "busuk_buah": [
        "buah membusuk berair dan berbau tidak sedap",
        "buah tomat bagian bawah menghitam dan menjadi lunak",
        "buah timun berlendir dan membusuk saat menyentuh tanah",
        "buah memiliki bercak basah yang semakin melebar",
        "buah muda menghitam lalu jatuh sebelum matang",
    ],

    # 22. AKAR GADA
    "akar_gada": [
        "akar kubis membengkak besar seperti gada atau benjolan",
        "tanaman kubis layu saat siang dan akarnya membentuk pembengkakan",
        "akar tanaman kubis berubah bentuk dan tanaman menjadi kerdil",
        "akar membesar tidak normal dan daun kubis menguning",
        "tanaman sulit tumbuh karena akar membengkak dan berubah bentuk",
    ],

    # 23. VIRUS MOSAIK
    "virus_mosaik": [
        "daun belang hijau muda dan hijau tua seperti pola mosaik",
        "daun memiliki corak belang kuning hijau yang tidak merata",
        "permukaan daun berkerut dengan pola warna mosaik",
        "daun dan buah memiliki pola belang tidak normal",
        "tanaman kerdil dengan daun belang seperti mosaik",
    ],

    # 24. VIRUS KERITING KUNING
    "virus_keriting_kuning": [
        "daun muda menguning dan menggulung ke atas seperti mangkuk",
        "pucuk cabai keriting kuning dan tanaman menjadi kerdil",
        "daun tomat mengecil menguning dan menggulung",
        "tulang daun menebal dan daun muda melengkung ke atas",
        "tanaman cabai mengalami keriting kuning dan sulit berbuah",
    ],

    # 25. KEKURANGAN UNSUR HARA
    "kekurangan_nutrisi": [
        "daun tua menguning merata dan tanaman tumbuh lambat",
        "tulang daun tetap hijau tetapi bagian di antaranya menguning",
        "daun berwarna ungu kemerahan dan pertumbuhan terhambat",
        "tepi daun menguning lalu kecokelatan seperti terbakar",
        "tanaman kerdil dan daun pucat karena kurang pupuk",
    ],

    # 26. CEKAMAN KEKERINGAN
    "cekaman_kekeringan": [
        "tanah retak dan tanaman layu karena sudah lama tidak hujan",
        "daun menggulung saat siang panas dan tanah sangat kering",
        "ujung daun mengering karena tanaman kekurangan air",
        "tanaman layu saat siang dan pulih setelah disiram",
        "bunga rontok dan daun mengering selama musim kemarau",
    ],

    # 27. TANAMAN SEHAT
    "sehat": [
        "tanaman tumbuh normal dan daun berwarna hijau segar",
        "daun terlihat sehat tidak ada bercak atau lubang",
        "tanaman tumbuh subur dan tidak terlihat hama maupun penyakit",
        "batang kokoh daun hijau dan pertumbuhan normal",
        "tanaman terlihat sehat dan buah berkembang dengan baik",
    ],
}

# Nama kategori untuk tampilan dan dokumentasi.
NAMA_KATEGORI_V2 = {
    "hama_ulat": "Serangan Ulat",
    "kutu_daun": "Serangan Kutu Daun",
    "kutu_kebul": "Serangan Kutu Kebul",
    "thrips": "Serangan Thrips",
    "tungau": "Serangan Tungau",
    "pengorok_daun": "Serangan Pengorok Daun",
    "penggerek_tanaman": "Serangan Penggerek Tanaman",
    "layu_bakteri": "Layu Bakteri",
    "layu_fusarium": "Layu Fusarium",
    "layu_verticillium": "Layu Verticillium",
    "bercak_daun": "Bercak Daun",
    "hawar_daun": "Hawar Daun",
    "embun_tepung": "Embun Tepung",
    "embun_bulu": "Embun Bulu",
    "hawar_bakteri": "Hawar Bakteri",
    "blas_padi": "Penyakit Blas Padi",
    "bercak_cokelat_padi": "Bercak Cokelat Padi",
    "hawar_pelepah_padi": "Hawar Pelepah Padi",
    "antraknosa": "Antraknosa",
    "busuk_akar": "Busuk Akar dan Pangkal Batang",
    "busuk_buah": "Busuk Buah",
    "akar_gada": "Akar Gada",
    "virus_mosaik": "Virus Mosaik",
    "virus_keriting_kuning": "Virus Keriting Kuning",
    "kekurangan_nutrisi": "Kekurangan Unsur Hara",
    "cekaman_kekeringan": "Cekaman Kekeringan",
    "sehat": "Tanaman Sehat",
}

# Alias agar modul lain dapat memakai nama GEJALA.
GEJALA = GEJALA_V2
