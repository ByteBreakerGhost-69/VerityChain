-- Simpul pohon Merkle disimpan, jadi akar dan bukti tidak perlu dihitung ulang dari semua daun.
-- Simpul (level, idx) mencakup daun idx * 2^level sampai sebelum (idx + 1) * 2^level, dan hanya ada jika lengkap.
create table log_nodes (
  level integer not null check (level between 0 and 31),
  idx integer not null check (idx >= 0),
  hash bytea not null check (length(hash) = 32),
  primary key (level, idx)
);
insert into log_nodes (level, idx, hash) select 0, idx, sha256('\x00'::bytea || hash) from log_leaves;
do $$
declare k integer := 0;
begin
  loop
    insert into log_nodes (level, idx, hash)
      select k + 1, a.idx / 2, sha256('\x01'::bytea || a.hash || b.hash)
      from log_nodes a join log_nodes b on b.level = k and b.idx = a.idx + 1
      where a.level = k and a.idx % 2 = 0;
    exit when not found;
    k := k + 1;
  end loop;
end $$;
create trigger nodes_tetap before update or delete on log_nodes for each row execute function tolak_perubahan();
create trigger nodes_kosong before truncate on log_nodes for each statement execute function tolak_perubahan();
create trigger events_kosong before truncate on credential_events for each statement execute function tolak_perubahan();

-- Ikatan ke kunci perangkat pemegang (klaim cnf, RFC 7800). Null berarti belum diikat.
alter table credentials add column holder_jkt text;
-- Nomor status milik salinan lama yang sudah digantikan; di daftar status publik selalu tertulis dicabut.
create table retired_slots (
  status_list_id uuid not null references status_lists(id),
  status_index integer not null,
  credential_id text not null references credentials(id),
  at timestamptz not null default now(),
  primary key (status_list_id, status_index)
);
alter table credential_events drop constraint credential_events_kind_check;
alter table credential_events add constraint credential_events_kind_check check (kind in ('issued', 'suspended', 'revoked', 'reactivated', 'bound'));

-- Permintaan bukti langsung dari pemeriksa: sekali pakai, berumur pendek, dijawab dengan tanda tangan pemegang.
create table verify_requests (
  id uuid primary key,
  code_idx bytea not null unique,
  secret_hash bytea not null,
  nonce text not null,
  audience text not null,
  purpose text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  answered_at timestamptz,
  result_enc bytea
);
create index on verify_requests (expires_at);
create index on rate_limits (expires_at);
create index on presentations (credential_id);
