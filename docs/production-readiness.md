# AgencyFlow: jalan menuju produksi

## Selesai (branch fix/role-access)
- Akses per role; pendaftar baru menjadi `client`; secret JWT wajib.
- Invoice: validasi, nomor unik, ubah status, filter, cetak/PDF.
- Klien: tambah, ubah, hapus (ditolak bila masih dipakai).
- Quotation hanya bisa dikonversi sekali (kolom baru `quotations.project_id`; jalankan ulang `schema.sql` pada database lama).
- Quotation: alur Draft → Sent → Accepted/Rejected, ubah, hapus, validasi.
- Proyek: klien tersimpan, buka detail dari daftar, ubah, hapus. Task: penanggung jawab tersimpan, ubah, hapus, tambah per kolom.
- Dashboard memakai angka asli; sidebar responsif; pencarian dan notifikasi tiruan di header dihapus.
- Halaman Team (admin: buat akun, ubah role, nonaktifkan, reset password) dan Settings (nama, password).
- Role dibaca dari database tiap request; password minimal 8 karakter; kredensial demo hanya tampil saat development.
- Portal klien: proyek, quotation (setujui/tolak), dan invoice milik sendiri. Password klien diatur admin di halaman Team.

## Belum
- [ ] Quotation: item per baris, PDF, kirim email
- [ ] Drag Kanban, timer, edit proyek dan task: uji di browser
- [ ] Reset password mandiri lewat email (butuh layanan email); cabut token lama setelah ganti password
- [ ] Ganti password akun contoh di schema.sql sebelum produksi (jangan seed di produksi)
- [ ] Pencarian global dan notifikasi (bila memang dibutuhkan)
- [ ] Notifikasi realtime
- [ ] Fitur AI: uji dengan API key
- [ ] Desain: samakan komponen, modal AI di mobile, nilai mata uang di modal AI, ganti testimoni dan kredensial demo
- [ ] Produksi: CORS dibatasi, rate limit login, migrasi database, keluarkan server/dist dari git, CI, panduan deploy, README
