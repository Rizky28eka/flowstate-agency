# Deploy ke agencyflow.hellobolo.id

Dipakai untuk pemasangan di VPS.

1. DNS: record A `agencyflow.hellobolo.id` ke IP VPS.
2. Kode di `/var/www/agencyflow`, lalu `npm ci --ignore-scripts && npm run build`.
3. Database: buat database dan user, jalankan `psql -f server/src/db/schema.sql` (tanpa data contoh).
4. `/etc/agencyflow.env` (mode 600): `PORT=5001`, `HOST=127.0.0.1`, `DATABASE_URL`, `JWT_SECRET` (acak, panjang), `GEMINI_API_KEY` (opsional `GEMINI_API_KEY_2`..`_9` dan `GEMINI_MODEL`) bila memakai AI.
5. Pasang `agencyflow.service` dan `nginx.conf`, lalu `certbot --nginx -d agencyflow.hellobolo.id`.
6. Firewall: port 5001 tidak boleh terbuka ke internet.
7. Pendaftaran umum tertutup (buka hanya dengan `ALLOW_REGISTRATION=true`). Buat superadmin:
   `cd server && set -a && . /etc/agencyflow.env && ADMIN_EMAIL=... ADMIN_NAME=... ADMIN_PASSWORD=... node dist/scripts/create-admin.js`

## Pembaruan

Setelah menarik kode baru: `npm ci --ignore-scripts && npm run build`, **jalankan lagi** `psql -f server/src/db/schema.sql`
(aman diulang), `systemctl restart agencyflow`. Opsional: `CORS_ORIGIN`, `AI_HOURLY_LIMIT` (bawaan 30).

## Cadangan

`install -m 755 deploy/backup.sh /usr/local/bin/agencyflow-backup`, salin `agencyflow-backup.{service,timer}` ke
`/etc/systemd/system/`, lalu `systemctl enable --now agencyflow-backup.timer`. Cadangan disimpan 14 hari di
`/var/backups/agencyflow` dan tiap kali diuji pulih. Cadangan masih satu server: salin juga ke tempat lain.
