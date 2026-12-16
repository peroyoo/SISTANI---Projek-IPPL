"""Akun SISTANI: OTP pendaftaran petani dan password untuk login."""

from datetime import timedelta
import io
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.security import OAuth2PasswordRequestForm
from PIL import Image
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import OtpKode, User
from app.schemas import (
    LoginIn,
    LoginPetaniIn,
    LupaPasswordMintaIn,
    LupaPasswordVerifikasiIn,
    OtpMintaIn,
    OtpMintaOut,
    OtpVerifikasiIn,
    OtpEmailMintaIn,
    OtpEmailVerifikasiIn,
    OtpPasswordMintaIn,
    OtpPasswordVerifikasiIn,
    OtpPasswordCekIn,
    PesanOut,
    ProfilUbahIn,
    TokenOut,
    UserOut,
)
from app.security import buat_token, hash_password, verifikasi_password
from app.services.otp import (
    batas_kedaluwarsa,
    buat_kode,
    hash_kode,
    kode_cocok,
    normalisasi_email,
    samarkan_email,
)
from app.services.email import GagalKirimEmail, kirim_otp_email
from app.waktu import ke_aware, sekarang

router = APIRouter(prefix="/auth", tags=["Akun"])


def _buat_respons_login(user: User) -> TokenOut:
    return TokenOut(
        access_token=buat_token(user.id, user.role),
        role=user.role,
        nama=user.nama,
    )


def _proses_login(db: Session, email: str, password: str) -> TokenOut:
    """Login admin menggunakan email dan password."""
    user = db.scalar(
        select(User).where(User.email == email.strip().lower())
    )

    if (
        user is None
        or user.role != "admin"
        or user.password_hash is None
        or not verifikasi_password(password, user.password_hash)
    ):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Email atau password salah.",
        )

    if not user.aktif:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Akun Anda dinonaktifkan. Hubungi admin.",
        )

    return _buat_respons_login(user)


@router.post(
    "/otp/minta",
    response_model=OtpMintaOut,
    summary="Meminta OTP email untuk pendaftaran petani",
)
def minta_otp(data: OtpMintaIn, db: Session = Depends(get_db)):
    """Membuat OTP dan mengirimkannya melalui email."""
    settings = get_settings()
    email = normalisasi_email(str(data.email))

    user = db.scalar(select(User).where(User.email == email))

    if user is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email sudah terdaftar.",
        )

    waktu_sekarang = sekarang()

    otp_terakhir = db.scalar(
        select(OtpKode)
        .where(OtpKode.email == email)
        .order_by(OtpKode.dibuat_pada.desc())
        .limit(1)
    )

    if otp_terakhir is not None:
        selisih = (
            waktu_sekarang - ke_aware(otp_terakhir.dibuat_pada)
        ).total_seconds()

        if selisih < settings.otp_jeda_detik:
            sisa = max(1, settings.otp_jeda_detik - int(selisih))
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                f"Tunggu {sisa} detik sebelum meminta OTP lagi.",
            )

    satu_jam_lalu = waktu_sekarang - timedelta(hours=1)

    jumlah_permintaan = db.scalar(
        select(func.count())
        .select_from(OtpKode)
        .where(
            OtpKode.email == email,
            OtpKode.dibuat_pada >= satu_jam_lalu,
        )
    ) or 0

    if jumlah_permintaan >= settings.otp_maks_per_jam:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Batas permintaan OTP per jam sudah tercapai.",
        )

    otp_lama = db.scalars(
        select(OtpKode).where(
            OtpKode.email == email,
            OtpKode.tujuan == "daftar",
            OtpKode.terpakai.is_(False),
        )
    ).all()

    for item in otp_lama:
        item.terpakai = True

    kode = buat_kode()

    otp = OtpKode(
        nomor_wa=None,
        email=email,
        tujuan="daftar",
        nama_calon=data.nama.strip(),
        password_hash=hash_password(data.password),
        kode_hash=hash_kode(email, "daftar", kode),
        kedaluwarsa=batas_kedaluwarsa(waktu_sekarang),
        percobaan=0,
        terpakai=False,
    )

    db.add(otp)
    db.commit()
    db.refresh(otp)

    try:
        kirim_otp_email(email, kode)
    except GagalKirimEmail as error:
        db.delete(otp)
        db.commit()
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            str(error),
        ) from error

    return OtpMintaOut(
        pesan="Kode OTP berhasil dikirim ke email.",
        email=samarkan_email(email),
        berlaku_detik=settings.otp_berlaku_menit * 60,
        jeda_kirim_detik=settings.otp_jeda_detik,
    )


@router.post(
    "/otp/verifikasi",
    response_model=TokenOut,
    summary="Memverifikasi OTP email pendaftaran petani",
)
def verifikasi_otp(
    data: OtpVerifikasiIn,
    db: Session = Depends(get_db),
):
    """Memverifikasi OTP email dan membuat akun petani."""
    email = normalisasi_email(str(data.email))

    otp = db.scalar(
        select(OtpKode)
        .where(
            OtpKode.email == email,
            OtpKode.tujuan == "daftar",
            OtpKode.terpakai.is_(False),
        )
        .order_by(OtpKode.dibuat_pada.desc())
        .limit(1)
    )

    if otp is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP tidak ditemukan atau sudah digunakan.",
        )

    waktu_sekarang = sekarang()

    if ke_aware(otp.kedaluwarsa) <= waktu_sekarang:
        otp.terpakai = True
        db.commit()
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP sudah kedaluwarsa. Silakan minta kode baru.",
        )

    settings = get_settings()

    if otp.percobaan >= settings.otp_maks_percobaan:
        otp.terpakai = True
        db.commit()
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Batas percobaan OTP sudah tercapai.",
        )

    if not kode_cocok(email, "daftar", data.kode, otp.kode_hash):
        otp.percobaan += 1

        if otp.percobaan >= settings.otp_maks_percobaan:
            otp.terpakai = True

        db.commit()

        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP salah.",
        )

    if db.scalar(select(User).where(User.email == email)):
        otp.terpakai = True
        db.commit()
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email sudah terdaftar.",
        )

    if not otp.password_hash:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Data password pendaftaran tidak ditemukan. Silakan daftar ulang.",
        )

    user = User(
        nama=otp.nama_calon or "",
        email=email,
        nomor_wa=None,
        password_hash=otp.password_hash,
        role="petani",
    )

    otp.terpakai = True
    otp.password_hash = None

    db.add(user)
    db.commit()
    db.refresh(user)

    return _buat_respons_login(user)

@router.post(
    "/login",
    response_model=TokenOut,
    summary="Login Admin menggunakan email dan password",
)
def login(data: LoginIn, db: Session = Depends(get_db)):
    return _proses_login(db, data.email, data.password)

@router.post(
    "/login-petani",
    response_model=TokenOut,
    summary="Login petani menggunakan email dan password",
)
def login_petani(
    data: LoginPetaniIn,
    db: Session = Depends(get_db),
):
    email = normalisasi_email(str(data.email))

    user = db.scalar(
        select(User).where(
            User.email == email,
            User.role == "petani",
        )
    )

    if (
        user is None
        or user.password_hash is None
        or not verifikasi_password(data.password, user.password_hash)
    ):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Email atau password salah.",
        )

    if not user.aktif:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Akun Anda dinonaktifkan. Hubungi admin.",
        )

    return _buat_respons_login(user)



@router.post("/token", response_model=TokenOut, include_in_schema=False)
def login_form(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Dipakai tombol Authorize di halaman /docs untuk admin."""
    return _proses_login(db, form.username, form.password)


@router.get(
    "/me",
    response_model=UserOut,
    summary="Profil akun yang sedang login",
)
def saya(user: User = Depends(get_current_user)):
    return user


@router.put(
    "/profil",
    response_model=UserOut,
    summary="Mengubah nama profil",
)
def ubah_profil(
    data: ProfilUbahIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.nama = data.nama.strip()
    db.commit()
    db.refresh(user)
    return user


def _buat_otp_akun(
    db: Session,
    user: User,
    email: str,
    tujuan: str,
):
    settings = get_settings()
    waktu_sekarang = sekarang()

    otp_terakhir = db.scalar(
        select(OtpKode)
        .where(
            OtpKode.user_id == user.id,
            OtpKode.tujuan == tujuan,
        )
        .order_by(OtpKode.dibuat_pada.desc())
        .limit(1)
    )

    if otp_terakhir is not None:
        selisih = (
            waktu_sekarang - ke_aware(otp_terakhir.dibuat_pada)
        ).total_seconds()

        if selisih < settings.otp_jeda_detik:
            sisa = max(1, settings.otp_jeda_detik - int(selisih))
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                f"Tunggu {sisa} detik sebelum meminta OTP lagi.",
            )

    satu_jam_lalu = waktu_sekarang - timedelta(hours=1)

    jumlah_permintaan = db.scalar(
        select(func.count())
        .select_from(OtpKode)
        .where(
            OtpKode.user_id == user.id,
            OtpKode.tujuan == tujuan,
            OtpKode.dibuat_pada >= satu_jam_lalu,
        )
    ) or 0

    if jumlah_permintaan >= settings.otp_maks_per_jam:
        raise HTTPException(
            status.HTTP_429_TOO_MANY_REQUESTS,
            "Batas permintaan OTP per jam sudah tercapai.",
        )

    otp_lama = db.scalars(
        select(OtpKode).where(
            OtpKode.user_id == user.id,
            OtpKode.tujuan == tujuan,
            OtpKode.terpakai.is_(False),
        )
    ).all()

    for item in otp_lama:
        item.terpakai = True

    kode = buat_kode()

    otp = OtpKode(
        user_id=user.id,
        nomor_wa=None,
        email=email,
        tujuan=tujuan,
        kode_hash=hash_kode(email, tujuan, kode),
        kedaluwarsa=batas_kedaluwarsa(waktu_sekarang),
        percobaan=0,
        terpakai=False,
    )

    db.add(otp)
    db.commit()
    db.refresh(otp)

    try:
        kirim_otp_email(email, kode, tujuan)
    except GagalKirimEmail as error:
        db.delete(otp)
        db.commit()
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            str(error),
        ) from error

    return OtpMintaOut(
        pesan="Kode OTP berhasil dikirim ke email.",
        email=samarkan_email(email),
        berlaku_detik=settings.otp_berlaku_menit * 60,
        jeda_kirim_detik=settings.otp_jeda_detik,
    )


def _ambil_otp_akun(
    db: Session,
    user: User,
    email: str,
    tujuan: str,
    kode: str,
):
    otp = db.scalar(
        select(OtpKode)
        .where(
            OtpKode.user_id == user.id,
            OtpKode.email == email,
            OtpKode.tujuan == tujuan,
            OtpKode.terpakai.is_(False),
        )
        .order_by(OtpKode.dibuat_pada.desc())
        .limit(1)
    )

    if otp is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP tidak ditemukan atau sudah digunakan.",
        )

    waktu_sekarang = sekarang()
    settings = get_settings()

    if ke_aware(otp.kedaluwarsa) <= waktu_sekarang:
        otp.terpakai = True
        db.commit()
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP sudah kedaluwarsa. Silakan minta kode baru.",
        )

    if otp.percobaan >= settings.otp_maks_percobaan:
        otp.terpakai = True
        db.commit()
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Batas percobaan OTP sudah tercapai.",
        )

    if not kode_cocok(email, tujuan, kode, otp.kode_hash):
        otp.percobaan += 1

        if otp.percobaan >= settings.otp_maks_percobaan:
            otp.terpakai = True

        db.commit()
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kode OTP salah.",
        )

    return otp


@router.post(
    "/lupa-password/minta",
    response_model=PesanOut,
    summary="Meminta OTP untuk lupa password petani",
)
def minta_otp_lupa_password(
    data: LupaPasswordMintaIn,
    db: Session = Depends(get_db),
):
    email = normalisasi_email(str(data.email))
    user = db.scalar(
        select(User).where(
            func.lower(User.email) == email,
            User.role == "petani",
        )
    )

    if user is not None and user.aktif and user.password_hash:
        _buat_otp_akun(db, user, email, "reset")

    return PesanOut(
        pesan="Jika email terdaftar, kode OTP akan dikirim ke email tersebut."
    )


@router.post(
    "/lupa-password/verifikasi",
    response_model=PesanOut,
    summary="Mengatur password baru dengan OTP",
)
def verifikasi_otp_lupa_password(
    data: LupaPasswordVerifikasiIn,
    db: Session = Depends(get_db),
):
    email = normalisasi_email(str(data.email))
    user = db.scalar(
        select(User).where(
            func.lower(User.email) == email,
            User.role == "petani",
        )
    )

    if user is None or not user.aktif or not user.password_hash:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Email atau kode OTP tidak valid.",
        )

    otp = _ambil_otp_akun(db, user, email, "reset", data.kode)
    user.password_hash = hash_password(data.password_baru)
    otp.terpakai = True
    db.commit()

    return PesanOut(pesan="Password berhasil diubah. Silakan masuk kembali.")

@router.post(
    "/otp/profil-email/minta",
    response_model=OtpMintaOut,
    summary="Meminta OTP untuk mengganti email",
)
def minta_otp_email_profil(
    data: OtpEmailMintaIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    email = normalisasi_email(str(data.email))

    if email == normalisasi_email(user.email or ""):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Email baru sama dengan email saat ini.",
        )

    email_dipakai = db.scalar(
        select(User).where(func.lower(User.email) == email)
    )

    if email_dipakai:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email sudah digunakan akun lain.",
        )

    hasil = _buat_otp_akun(db, user, email, "email")

    otp = db.scalar(
        select(OtpKode)
        .where(
            OtpKode.user_id == user.id,
            OtpKode.email == email,
            OtpKode.tujuan == "email",
            OtpKode.terpakai.is_(False),
        )
        .order_by(OtpKode.dibuat_pada.desc())
        .limit(1)
    )
    if otp is not None:
        otp.nama_calon = data.nama.strip()
        db.commit()

    return hasil


@router.post(
    "/otp/profil-email/verifikasi",
    response_model=UserOut,
    summary="Memverifikasi dan mengganti email profil",
)
def verifikasi_otp_email_profil(
    data: OtpEmailVerifikasiIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    email = normalisasi_email(str(data.email))
    otp = _ambil_otp_akun(db, user, email, "email", data.kode)

    email_dipakai = db.scalar(
        select(User).where(
            func.lower(User.email) == email,
            User.id != user.id,
        )
    )

    if email_dipakai:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Email sudah digunakan akun lain.",
        )

    user.email = email
    user.nama = otp.nama_calon or user.nama
    otp.terpakai = True
    db.commit()
    db.refresh(user)
    return user


@router.post(
    "/otp/ubah-password/minta",
    response_model=OtpMintaOut,
    summary="Meminta OTP untuk mengubah password",
)
def minta_otp_password(
    data: OtpPasswordMintaIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user.password_hash or not verifikasi_password(
        data.password_lama,
        user.password_hash,
    ):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Password lama salah.",
        )

    if not user.email:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Akun belum memiliki email untuk menerima OTP.",
        )

    email = normalisasi_email(user.email)
    return _buat_otp_akun(db, user, email, "password")


@router.post(
    "/otp/ubah-password/cek",
    response_model=PesanOut,
    summary="Memverifikasi OTP tanpa mengubah password",
)
def cek_otp_password(
    data: OtpPasswordCekIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    email = normalisasi_email(user.email or "")

    if not email:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Akun belum memiliki email.",
        )

    _ambil_otp_akun(db, user, email, "password", data.kode)

    return PesanOut(pesan="Kode OTP berhasil diverifikasi.")



@router.post(
    "/otp/ubah-password/verifikasi",
    response_model=PesanOut,
    summary="Memverifikasi OTP dan menyimpan password baru",
)
def verifikasi_otp_password(
    data: OtpPasswordVerifikasiIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not user.password_hash:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Password akun tidak ditemukan.",
        )

    email = normalisasi_email(user.email or "")
    if not email:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Akun belum memiliki email.",
        )

    if verifikasi_password(data.password_baru, user.password_hash):
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Kata sandi baru tidak boleh sama dengan kata sandi lama.",
        )

    otp = _ambil_otp_akun(db, user, email, "password", data.kode)
    user.password_hash = hash_password(data.password_baru)
    otp.terpakai = True
    db.commit()

    return PesanOut(pesan="Password berhasil diubah.")

@router.post(
    "/foto-profil",
    response_model=UserOut,
    summary="Mengunggah foto profil",
)
async def unggah_foto_profil(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    jenis_foto = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    }
    ekstensi = jenis_foto.get(file.content_type or "")

    if not ekstensi:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Format foto harus JPG, PNG, atau WEBP.",
        )

    settings = get_settings()
    maks = settings.maks_ukuran_foto_mb * 1024 * 1024
    isi = await file.read(maks + 1)

    if len(isi) > maks:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Ukuran foto maksimal {settings.maks_ukuran_foto_mb} MB.",
        )

    try:
        Image.open(io.BytesIO(isi)).verify()
    except Exception:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "File yang diunggah bukan gambar yang valid.",
        )

    nama_file = f"{uuid.uuid4().hex}.{ekstensi}"
    folder = Path(settings.upload_dir) / "profil" / str(user.id)
    folder.mkdir(parents=True, exist_ok=True)

    lokasi = folder / nama_file
    lokasi.write_bytes(isi)

    user.foto_profil = f"profil/{user.id}/{nama_file}"
    db.commit()
    db.refresh(user)

    return user




@router.delete(
    "/foto-profil",
    response_model=UserOut,
    summary="Menghapus foto profil",
)
def hapus_foto_profil(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.foto_profil:
        settings = get_settings()
        folder_user = (
            Path(settings.upload_dir) / "profil" / str(user.id)
        ).resolve()
        lokasi = (Path(settings.upload_dir) / user.foto_profil).resolve()

        if lokasi.parent == folder_user and lokasi.is_file():
            lokasi.unlink()

        user.foto_profil = None
        db.commit()
        db.refresh(user)

    return user
