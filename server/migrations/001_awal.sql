create table users (
  id uuid primary key,
  email text not null unique check (email = lower(email)),
  name text not null,
  password_hash text not null,
  email_verified_at timestamptz,
  platform_admin boolean not null default false,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create table sessions (
  id uuid primary key,
  token_hash bytea not null unique,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  confirmed_at timestamptz not null default now(),
  agent text not null default ''
);
create index on sessions (user_id);
create table email_tokens (
  token_hash bytea primary key,
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('verify', 'reset')),
  expires_at timestamptz not null,
  used_at timestamptz
);
create table rate_limits (
  key text not null,
  bucket integer not null,
  count integer not null,
  expires_at timestamptz not null,
  primary key (key, bucket)
);

create table orgs (
  id uuid primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  website text not null default '',
  state text not null default 'ditinjau' check (state in ('ditinjau', 'terverifikasi', 'dibekukan', 'ditolak')),
  review_at timestamptz,
  created_by uuid not null references users(id),
  created_at timestamptz not null default now()
);
create table memberships (
  org_id uuid not null references orgs(id),
  user_id uuid not null references users(id),
  role text not null check (role in ('admin', 'petugas', 'auditor')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index on memberships (user_id);
create table invites (
  id uuid primary key,
  token_hash bytea not null unique,
  org_id uuid not null references orgs(id),
  email text not null,
  role text not null check (role in ('admin', 'petugas', 'auditor')),
  expires_at timestamptz not null,
  used_at timestamptz
);
create table issuer_keys (
  kid text primary key,
  org_id uuid not null references orgs(id),
  public_jwk jsonb not null,
  private_enc bytea not null,
  state text not null default 'aktif' check (state in ('aktif', 'pensiun', 'bocor')),
  created_at timestamptz not null default now(),
  retired_at timestamptz
);
create unique index one_active_key on issuer_keys (org_id) where state = 'aktif';

create table templates (
  id uuid not null,
  version integer not null,
  org_id uuid not null references orgs(id),
  name text not null,
  note text not null default '',
  months integer check (months between 1 and 1200),
  fields jsonb not null,
  created_by uuid not null references users(id),
  created_at timestamptz not null default now(),
  primary key (id, version)
);
create index on templates (org_id);

create table status_lists (
  id uuid primary key,
  org_id uuid not null references orgs(id),
  size integer not null,
  used integer not null default 0,
  created_at timestamptz not null default now()
);
create index on status_lists (org_id);

create table log_leaves (
  idx integer primary key check (idx >= 0),
  hash bytea not null unique check (length(hash) = 32),
  at timestamptz not null default now()
);
create table credentials (
  id text primary key check (id ~ '^VC-[A-Z0-9]{4}-[A-Z0-9]{4}$'),
  org_id uuid not null references orgs(id),
  template_id uuid not null,
  template_version integer not null,
  title text not null,
  subject_user_id uuid references users(id),
  subject_email_idx bytea not null,
  subject_enc bytea not null,
  payload_enc bytea not null,
  kid text not null references issuer_keys(kid),
  status text not null default 'active' check (status in ('active', 'suspended', 'revoked')),
  status_list_id uuid not null references status_lists(id),
  status_index integer not null,
  leaf_idx integer not null unique references log_leaves(idx),
  issued_at timestamptz not null,
  expires_at timestamptz,
  issued_by uuid not null references users(id),
  idem_key text not null,
  request_hash bytea not null,
  foreign key (template_id, template_version) references templates (id, version),
  unique (status_list_id, status_index),
  unique (org_id, idem_key)
);
create index on credentials (org_id, issued_at desc);
create index on credentials (subject_user_id);
create index on credentials (subject_email_idx) where subject_user_id is null;
create table credential_events (
  id uuid primary key,
  credential_id text not null references credentials(id),
  at timestamptz not null default now(),
  kind text not null check (kind in ('issued', 'suspended', 'revoked', 'reactivated')),
  reason text not null default ''
);
create index on credential_events (credential_id);

create table presentations (
  id uuid primary key,
  code_idx bytea not null unique,
  code_enc bytea not null,
  credential_id text not null references credentials(id),
  user_id uuid not null references users(id),
  audience text not null,
  purpose text not null,
  claim_keys jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  withdrawn_at timestamptz,
  checks integer not null default 0
);
create index on presentations (user_id);

create table log_checkpoints (
  size integer primary key,
  root bytea not null,
  statement text not null,
  at timestamptz not null default now(),
  chain_ref text
);
create table system_keys (
  name text primary key,
  public_jwk jsonb not null,
  private_enc bytea not null
);

create table mail_queue (
  id uuid primary key,
  content_enc bytea not null,
  attempts integer not null default 0,
  next_at timestamptz not null default now(),
  last_error text not null default ''
);
create index on mail_queue (next_at);

create table audit (
  seq integer primary key,
  id uuid not null unique,
  at timestamptz not null,
  org_id uuid,
  actor_id uuid,
  actor text not null,
  action text not null,
  target text not null,
  ok boolean not null,
  request_id text not null,
  prev_hash bytea not null,
  hash bytea not null
);
create index on audit (org_id, seq desc);

create function tolak_perubahan() returns trigger language plpgsql as $$
begin
  raise exception 'tabel % hanya bisa ditambah', tg_table_name;
end $$;
create trigger audit_tetap before update or delete on audit for each row execute function tolak_perubahan();
create trigger leaves_tetap before update or delete on log_leaves for each row execute function tolak_perubahan();
create trigger events_tetap before update or delete on credential_events for each row execute function tolak_perubahan();
create trigger audit_kosong before truncate on audit for each statement execute function tolak_perubahan();
create trigger leaves_kosong before truncate on log_leaves for each statement execute function tolak_perubahan();
