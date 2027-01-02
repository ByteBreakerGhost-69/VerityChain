/** Jaringan uji yang boleh dipakai tanpa izin tambahan: Hardhat lokal, Base Sepolia, dan Sepolia. */
const UJI = new Set([31337, 84532, 11155111])
/** Jaringan utama memakai uang sungguhan, jadi harus diminta dengan sengaja dan menyebut nomornya. */
export function periksaJaringan(id: number, izin = process.env.IZINKAN_JARINGAN_UTAMA) {
  if (!UJI.has(id) && izin !== String(id)) throw new Error(`Jaringan ${id} bukan jaringan uji. Pemasangan di sana memakai uang sungguhan. Kalau memang disengaja, isi IZINKAN_JARINGAN_UTAMA=${id}`)
}
