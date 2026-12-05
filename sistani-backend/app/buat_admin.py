from getpass import getpass

from sqlalchemy import select

from app.database import SessionLocal
from app.models import User
from app.security import hash_password


def main():
    print("=== PENGATURAN AKUN ADMIN SISTANI ===")

    nama = input("Nama Admin: ").strip()
    email = input("Email Admin: ").strip().lower()

    if not nama or not email or "@" not in email:
        print("Nama atau email tidak valid.")
        return

    password = getpass("Password Admin: ")
    konfirmasi = getpass("Ulangi password: ")

    if password != konfirmasi:
        print("Password tidak cocok.")
        return

    if len(password) < 8 or len(password.encode("utf-8")) > 72:
        print("Password harus minimal 8 karakter dan maksimal 72 byte.")
        return

    with SessionLocal() as db:
        admins = db.scalars(
            select(User).where(User.role == "admin")
        ).all()

        if len(admins) > 1:
            print("Ada lebih dari satu Admin. Pengaturan dibatalkan.")
            return

        pemilik_email = db.scalar(
            select(User).where(User.email == email)
        )

        admin = admins[0] if admins else None

        if pemilik_email is not None and (
            admin is None or pemilik_email.id != admin.id
        ):
            print("Email tersebut sudah digunakan akun lain.")
            return

        if admin is None:
            admin = User(role="admin")
            db.add(admin)

        admin.nama = nama
        admin.email = email
        admin.password_hash = hash_password(password)
        admin.aktif = True

        db.commit()

    print("Akun Admin berhasil disimpan.")


if __name__ == "__main__":
    main()