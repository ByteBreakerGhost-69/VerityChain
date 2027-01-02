-- Persetujuan ketentuan layanan: versi mana dan kapan. Null berarti akun lama yang belum pernah ditanya.
alter table users add column terms_version text;
alter table users add column terms_at timestamptz;

-- Verifikasi dua langkah (TOTP, RFC 6238). totp_at null berarti rahasianya sudah dibuat tetapi belum diaktifkan.
alter table users add column totp_enc bytea;
alter table users add column totp_at timestamptz;
-- Langkah waktu terakhir yang sudah dipakai, supaya satu kode tidak bisa dipakai dua kali.
alter table users add column totp_step bigint not null default 0;
create table recovery_codes (
  user_id uuid not null references users(id) on delete cascade,
  hash bytea not null,
  primary key (user_id, hash)
);

-- Tawaran ke dompet pihak lain (OpenID4VCI 1.0, pre-authorized code). Sekali pakai dan berumur pendek.
create table wallet_offers (
  id uuid primary key,
  credential_id text not null references credentials(id),
  user_id uuid not null references users(id) on delete cascade,
  code_hash bytea not null unique,
  pin_hash bytea not null,
  tries integer not null default 0,
  token_hash bytea unique,
  expires_at timestamptz not null,
  done_at timestamptz
);
create index on wallet_offers (expires_at);
create index on wallet_offers (credential_id);
