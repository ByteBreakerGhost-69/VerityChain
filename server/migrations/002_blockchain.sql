create table leases (
  name text primary key,
  holder uuid not null,
  until timestamptz not null
);
create table chain_anchors (
  id uuid primary key,
  size integer not null references log_checkpoints(size),
  chain_id integer not null,
  contract text not null,
  nonce integer not null,
  raw text not null,
  hashes jsonb not null,
  state text not null default 'terkirim' check (state in ('terkirim', 'selesai', 'gagal')),
  created_at timestamptz not null default now(),
  sent_at timestamptz not null default now(),
  tx_hash text,
  block_number text,
  block_time timestamptz,
  error text not null default ''
);
-- Paling banyak satu transaksi berjalan untuk tiap kontrak
create unique index one_open_anchor on chain_anchors (chain_id, contract) where state = 'terkirim';
create unique index one_done_anchor on chain_anchors (chain_id, contract, size) where state = 'selesai';
create table chain_status (
  id integer primary key default 1 check (id = 1),
  error text not null default '',
  balance text not null default '',
  checked_at timestamptz not null default now()
);
