# AgencyFlow: jalan menuju produksi

## Selesai (branch fix/role-access, belum di-commit)
- Akses per role; pendaftar baru menjadi `client`; secret JWT wajib.
- Invoice: validasi, nomor unik, ubah status, filter, cetak/PDF.
- Klien: tambah, ubah, hapus (ditolak bila masih dipakai).
- Quotation hanya bisa dikonversi sekali (kolom baru `quotations.project_id`; jalankan ulang `schema.sql` pada database lama).
- Quotation: alur Draft → Sent → Accepted/Rejected, ubah, hapus, validasi.
- Proyek: klien tersimpan, buka detail dari daftar, ubah, hapus. Task: penanggung jawab tersimpan, ubah, hapus, tambah per kolom.
- Dashboard memakai angka asli; sidebar responsif; pencarian dan notifikasi tiruan di header dihapus.

## Belum
- [ ] Quotation: item per baris, PDF, kirim email
- [ ] Drag Kanban, timer, edit proyek dan task: uji di browser
- [ ] Manajemen staf dan role dari UI; halaman Settings; reset password
- [ ] Portal klien
- [ ] Pencarian global dan notifikasi (bila memang dibutuhkan)
- [ ] Notifikasi realtime
- [ ] Fitur AI: uji dengan API key
- [ ] Desain: samakan komponen, modal AI di mobile, nilai mata uang di modal AI, ganti testimoni dan kredensial demo
- [ ] Produksi: CORS dibatasi, rate limit login, migrasi database, keluarkan server/dist dari git, CI, panduan deploy, README
