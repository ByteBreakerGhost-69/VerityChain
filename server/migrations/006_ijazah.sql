-- Templat pendamping dokumen resmi. Kosong berarti templat biasa. Dipakai untuk menampilkan keterangan bahwa dokumen aslinya tetap yang sah.
alter table templates add column kind text not null default '' check (kind in ('', 'ijazah', 'transkrip'));
