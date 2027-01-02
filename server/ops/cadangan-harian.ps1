<#
  Cadangan harian terenkripsi dari laptop Windows. Alat PostgreSQL dijalankan lewat WSL.

  Sekali saja, salin alamat database di Neon (Connect, salin connection string), lalu:
      pwsh -File server\ops\cadangan-harian.ps1 -Pasang
  Alamat itu dibaca dari papan klip, tidak pernah ditampilkan, disimpan terenkripsi untuk akun Windows ini saja (DPAPI), lalu papan klipnya dikosongkan.

      -Jalankan   membuat satu cadangan sekarang (dipakai jadwal)
      -Keadaan    kapan cadangan terakhir berhasil
      -Lepas      menghapus jadwal dan rahasia tersimpan. Berkas cadangan tidak disentuh
#>
param([switch]$Pasang, [switch]$Jalankan, [switch]$Keadaan, [switch]$Lepas,
  [string]$Tujuan = 'D:\VerityChain-cadangan', [string]$BerkasKunci = 'D:\VerityChain-rahasia\KUNCI-PRODUKSI.txt', [string]$Jam = '20:00', [string]$Distro = 'Ubuntu',
  [string]$Alat = '$HOME/vc-uji/pg/usr', [string]$Nama = 'VerityChain cadangan harian', [switch]$TanpaJadwal)
$ErrorActionPreference = 'Stop'
$Simpan = Join-Path $Tujuan 'pengaturan'; $Rahasia = Join-Path $Simpan 'rahasia.xml'; $Catatan = Join-Path $Tujuan 'catatan.txt'
$Server = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

function ConvertTo-Wsl([string]$p) { '/mnt/' + $p.Substring(0, 1).ToLower() + $p.Substring(2).Replace('\', '/') }
function Write-Catatan([string]$t) { Add-Content -LiteralPath $Catatan -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $t" -Encoding utf8 }
# Rahasia lewat variabel lingkungan, bukan argumen, supaya tidak terlihat di daftar proses
function Invoke-Cadangan([string]$perintah, [string]$berkas, $r) {
  $lama = $env:WSLENV; $env:DATABASE_URL = $r.Alamat.GetNetworkCredential().Password; $env:BACKUP_KEY = $r.Kunci.GetNetworkCredential().Password; $env:WSLENV = 'DATABASE_URL:BACKUP_KEY'
  try {
    $sh = 'A="{0}"; export PATH="$(ls -d $A/lib/postgresql/*/bin | tail -1):$PATH" LD_LIBRARY_PATH="$(ls -d $A/lib/*-linux-gnu | head -1)"; case "$DATABASE_URL" in *verify-full*) export PGSSLROOTCERT=system;; esac; cd "{1}" && node ops/cadangan.ts {2} "{3}"' -f $Alat, (ConvertTo-Wsl $Server), $perintah, (ConvertTo-Wsl $berkas)
    # Lewat masukan standar: tanda kutip tidak diubah dalam perjalanan ke Linux. Tanda # menelan akhiran baris Windows
    $hasil = "$sh #" | & wsl.exe -d $Distro -e bash -s 2>&1 | ForEach-Object { "$_" -replace 'postgres(ql)?://\S+', '***' } | Where-Object { $_ -notmatch 'Warning|^\s*$|--trace' }
    if ($LASTEXITCODE -ne 0) { throw (($hasil | Select-Object -Last 2) -join ' ') }
    $hasil | Select-Object -Last 1
  } finally { Remove-Item Env:DATABASE_URL, Env:BACKUP_KEY -ErrorAction SilentlyContinue; $env:WSLENV = $lama }
}
<# Simpan semua dari 14 hari terakhir, lalu satu per minggu sampai 90 hari. Hanya berkas dengan nama buatan skrip ini yang boleh dihapus. #>
function Remove-Lama {
  $minggu = @{}
  Get-ChildItem -LiteralPath $Tujuan -Filter 'veritychain-*.vcb' | Where-Object { $_.Name -match '^veritychain-(\d{8})-(\d{4})\.vcb$' } | Sort-Object Name -Descending | ForEach-Object {
    $t = [datetime]::ParseExact($_.Name.Substring(12, 8), 'yyyyMMdd', $null); $umur = ((Get-Date).Date - $t).Days
    if ($umur -le 14) { return }
    $k = "$([System.Globalization.ISOWeek]::GetYear($t))-$([System.Globalization.ISOWeek]::GetWeekOfYear($t))"
    if ($umur -gt 90 -or $minggu[$k]) { Remove-Item -LiteralPath $_.FullName; Write-Catatan "DIHAPUS $($_.Name), umur $umur hari" } else { $minggu[$k] = $true }
  }
}
function Invoke-Harian {
  $f = Join-Path $Tujuan "veritychain-$(Get-Date -Format 'yyyyMMdd-HHmm').vcb"
  try {
    if (-not (Test-Path -LiteralPath $Rahasia)) { throw 'Belum dipasang. Jalankan dengan -Pasang' }
    $r = Import-Clixml -LiteralPath $Rahasia
    # Saat laptop baru bangun, jaringan dan database gratis butuh waktu
    for ($i = 1; ; $i++) { try { $null = Invoke-Cadangan 'buat' $f $r; break } catch { if ($i -ge 3) { throw }; Start-Sleep -Seconds (20 * $i) } }
    try { $isi = Invoke-Cadangan 'periksa' $f $r } catch { Rename-Item -LiteralPath $f -NewName ((Split-Path $f -Leaf) + '.rusak'); throw }
    Write-Catatan "BERHASIL $(Split-Path $f -Leaf), $((Get-Item -LiteralPath $f).Length) byte. $isi"
    # Yang lama baru dihapus setelah yang baru terbukti utuh
    Remove-Lama
    "Cadangan berhasil: $f`n$isi"
  } catch { Write-Catatan "GAGAL $($_.Exception.Message)"; throw }
}

if ($Pasang) {
  $alamat = (Get-Clipboard -Raw) -replace "^\s*(psql\s+)?['""]?|['""]?\s*$", ''
  if ($alamat -notmatch '^postgres(ql)?://[^:\s]+:[^@\s*]+@[^/\s]+/\w+') { throw 'Papan klip tidak berisi alamat database yang lengkap. Di Neon, tekan Show password dulu, lalu salin connection string-nya.' }
  $kunci = (Select-String -LiteralPath $BerkasKunci -Pattern '^BACKUP_KEY=(\S+)').Matches[0].Groups[1].Value
  $null = New-Item -ItemType Directory -Force $Simpan
  $ke = { param($v) [pscredential]::new('x', (ConvertTo-SecureString $v -AsPlainText -Force)) }
  # Sertifikat server diperiksa penuh: tanpa itu, orang di jaringan yang sama bisa menyamar sebagai database
  # Neon sering menawarkan database bawaan yang kosong; lebih baik ketahuan di sini daripada cadangannya hampa
  if ($alamat -notmatch '^postgres(ql)?://[^/]+/(veritychain|vc_uji_\w+)(\?|$)') { throw 'Database yang tersalin bukan veritychain. Di Neon, pilih database veritychain dulu, lalu salin lagi.' }
  if ($alamat -notmatch '@(127\.0\.0\.1|localhost)[:/]') { $alamat = if ($alamat -match 'sslmode=') { $alamat -replace 'sslmode=[\w-]+', 'sslmode=verify-full' } else { $alamat + $(if ($alamat.Contains('?')) { '&' } else { '?' }) + 'sslmode=verify-full' } }
  # pg_dump butuh sambungan langsung, bukan yang lewat pooler
  @{ Alamat = (& $ke ($alamat -replace '-pooler\.', '.')); Kunci = (& $ke $kunci) } | Export-Clixml -LiteralPath $Rahasia
  Set-Clipboard -Value ' '; Remove-Variable alamat, kunci
  Invoke-Harian
  if (-not $TanpaJadwal) {
    $a = New-ScheduledTaskAction -Execute (Get-Process -Id $PID).Path -Argument "-NoProfile -WindowStyle Hidden -File `"$PSCommandPath`" -Jalankan -Tujuan `"$Tujuan`" -Distro $Distro"
    $s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RunOnlyIfNetworkAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 20)
    $null = Register-ScheduledTask -TaskName $Nama -Action $a -Trigger (New-ScheduledTaskTrigger -Daily -At $Jam) -Settings $s -Description 'Cadangan terenkripsi database VerityChain' -Force
    "Terjadwal setiap hari pukul $Jam. Kalau laptop mati saat itu, dijalankan begitu menyala lagi."
  }
} elseif ($Jalankan) {
  try { Invoke-Harian } catch { if ([Environment]::UserInteractive) { $null = (New-Object -ComObject WScript.Shell).Popup("Cadangan VerityChain gagal. Lihat $Catatan", 60, 'VerityChain', 48) }; Write-Error $_; exit 1 }
} elseif ($Keadaan) {
  $ok = if (Test-Path -LiteralPath $Catatan) { Get-Content -LiteralPath $Catatan | Where-Object { $_ -match ' BERHASIL ' } | Select-Object -Last 1 }
  if (-not $ok) { 'Belum pernah berhasil.'; exit 1 }
  "Terakhir: $ok"; $t = Get-ScheduledTask -TaskName $Nama -ErrorAction SilentlyContinue; if ($t) { "Berikutnya: $((Get-ScheduledTaskInfo $t).NextRunTime)" } else { 'Jadwal belum terpasang.' }
  if (((Get-Date) - [datetime]::ParseExact($ok.Substring(0, 16), 'yyyy-MM-dd HH:mm', $null)).TotalHours -gt 48) { 'PERINGATAN: lebih dari 48 jam tanpa cadangan.'; exit 1 }
} elseif ($Lepas) {
  Unregister-ScheduledTask -TaskName $Nama -Confirm:$false -ErrorAction SilentlyContinue; Remove-Item -LiteralPath $Rahasia -Force -ErrorAction SilentlyContinue; 'Jadwal dan rahasia tersimpan dihapus. Berkas cadangan tetap ada.'
} else { Get-Help $PSCommandPath }
