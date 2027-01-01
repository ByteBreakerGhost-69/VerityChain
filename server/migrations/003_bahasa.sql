-- Bahasa surel untuk tiap akun. Mengikuti bahasa yang terakhir dipakai di antarmuka.
alter table users add column lang text not null default 'id' check (lang in ('id', 'en', 'zh'));
