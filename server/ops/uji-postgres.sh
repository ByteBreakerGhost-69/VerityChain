#!/usr/bin/env bash
# Uji di PostgreSQL asli (bukan yang tertanam), lalu cadangkan dan pulihkan. Butuh PGHOST, PGUSER, PGPASSWORD, dan alat PostgreSQL 18.
# Semua database di sini dibuat dan dihapus sendiri dengan awalan vc_uji_.
set -euo pipefail
cd "$(dirname "$0")/.."
url() { echo "postgres://$PGUSER:${PGPASSWORD:-}@$PGHOST:${PGPORT:-5432}/$1"; }
baru() { dropdb --if-exists "$1"; createdb "$1"; }
for t in akun kredensial pemegang penguatan; do
  baru "vc_uji_$t"; echo "== $t"
  UJI_PG=1 DATABASE_URL=$(url "vc_uji_$t") node --test --test-reporter=dot "test/$t.test.ts"
done

echo "== enam server menyala bersamaan di database kosong"
baru vc_uji_serentak; p=()
for i in 1 2 3 4 5 6; do DATABASE_URL=$(url vc_uji_serentak) node --input-type=module -e "const d = await (await import('./src/db.ts')).openDb(); await d.close()" & p+=($!); done
for i in "${p[@]}"; do wait "$i" || { echo "GAGAL: server berhenti saat migrasi bersamaan"; exit 1; }; done

echo "== cadangan dan pemulihan"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
eval "export $(node src/cli.ts keys:generate | tr '\n' ' ')"; export "$(node ops/cadangan.ts kunci)"
baru vc_uji_asal; baru vc_uji_pulih; baru vc_uji_isi
export DATABASE_URL=$(url vc_uji_asal)
UJI_PG=1 node ops/isi-contoh.ts
node ops/cadangan.ts buat "$tmp/a.vcb"
if node ops/cadangan.ts buat "$tmp/a.vcb" 2>/dev/null; then echo "GAGAL: cadangan lama tertimpa"; exit 1; fi
if grep -aq "nara@cadangan.id" "$tmp/a.vcb"; then echo "GAGAL: cadangan tidak terenkripsi"; exit 1; fi
node ops/cadangan.ts periksa "$tmp/a.vcb"
[ -z "$(ls "$tmp" | grep terbuka || true)" ] || { echo "GAGAL: salinan terbuka tertinggal"; exit 1; }
if PULIH_URL=$DATABASE_URL node ops/cadangan.ts pulihkan "$tmp/a.vcb" 2>/dev/null; then echo "GAGAL: menimpa database berisi"; exit 1; fi
cp "$tmp/a.vcb" "$tmp/b.vcb"; printf 'X' | dd of="$tmp/b.vcb" bs=1 seek=900 conv=notrunc 2>/dev/null
if node ops/cadangan.ts periksa "$tmp/b.vcb" 2>/dev/null; then echo "GAGAL: cadangan rusak dianggap utuh"; exit 1; fi
if PULIH_URL=$(url vc_uji_isi) node ops/cadangan.ts pulihkan "$tmp/b.vcb" 2>/dev/null; then echo "GAGAL: cadangan rusak diterima"; exit 1; fi
PULIH_URL=$(url vc_uji_pulih) node ops/cadangan.ts pulihkan "$tmp/a.vcb"
hitung() { psql -qAt -d "$1" -c "select (select count(*) from credentials), (select count(*) from audit), (select count(*) from log_nodes), (select md5(string_agg(payload_enc::text, '' order by id)) from credentials)"; }
[ "$(hitung vc_uji_asal)" = "$(hitung vc_uji_pulih)" ] || { echo "GAGAL: isi berbeda"; exit 1; }
DATABASE_URL=$(url vc_uji_pulih) node src/cli.ts audit:verify
# Isi tetap terbaca, dan penjaga "hanya bisa ditambah" ikut pulih
DATABASE_URL=$(url vc_uji_pulih) node src/cli.ts keys:rewrap >/dev/null
if psql -q -d vc_uji_pulih -c "delete from audit" 2>/dev/null; then echo "GAGAL: penjaga audit hilang"; exit 1; fi
for d in akun kredensial pemegang penguatan serentak asal pulih isi; do dropdb "vc_uji_$d"; done
echo "LOLOS: PostgreSQL asli, cadangan terenkripsi, dan pemulihan"
