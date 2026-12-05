# Deploy ke agencyflow.hellobolo.id

Dipakai untuk pemasangan di VPS.

1. DNS: record A `agencyflow.hellobolo.id` ke IP VPS.
2. Kode di `/var/www/agencyflow`, lalu `npm ci --ignore-scripts && npm run build`.
3. Database: buat database dan user, jalankan `psql -f server/src/db/schema.sql` (tanpa data contoh).
4. `/etc/agencyflow.env` (mode 600): `PORT=5001`, `HOST=127.0.0.1`, `DATABASE_URL`, `JWT_SECRET` (acak, panjang), `ANTHROPIC_API_KEY` bila memakai AI.
5. Pasang `agencyflow.service` dan `nginx.conf`, lalu `certbot --nginx -d agencyflow.hellobolo.id`.
6. Firewall: port 5001 tidak boleh terbuka ke internet.
7. Daftar lewat web, lalu `UPDATE users SET role='superadmin' WHERE email='...';`
