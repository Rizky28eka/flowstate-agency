#!/usr/bin/env bash
# Cadangan harian database AgencyFlow, diuji pulih ke database sementara. Dipasang di /usr/local/bin/agencyflow-backup.
set -euo pipefail
DIR=/var/backups/agencyflow
set -a; . /etc/agencyflow.env; set +a
DB=$(printf '%s' "$DATABASE_URL" | sed -E 's#.*/([^/?]+).*#\1#')
FILE=$DIR/daily-$(date +%Y%m%d-%H%M%S).dump
CHECK=${DB}_restore_check

mkdir -p "$DIR" && chmod 700 "$DIR"
umask 077
pg_dump "$DATABASE_URL" -Fc -f "$FILE"

# Uji pulih: cadangan yang tidak pernah dipulihkan belum terbukti.
runuser -u postgres -- dropdb --if-exists "$CHECK"
runuser -u postgres -- createdb "$CHECK"
trap 'runuser -u postgres -- dropdb --if-exists "$CHECK"' EXIT
runuser -u postgres -- pg_restore --no-owner --no-privileges -d "$CHECK" < "$FILE"
live=$(psql "$DATABASE_URL" -Atc 'select count(*) from users')
back=$(runuser -u postgres -- psql -d "$CHECK" -Atc 'select count(*) from users')
[ "$live" = "$back" ] || { echo "uji pulih gagal: users $live != $back"; exit 1; }

find "$DIR" -name 'daily-*.dump' -mtime +14 -delete
echo "cadangan ok: $FILE ($(du -h "$FILE" | cut -f1)), users=$back"
