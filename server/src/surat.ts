import type { Ctx } from './http.ts'

/** Semua isi surel dalam tiga bahasa. Alasan yang ditulis orang dikirim apa adanya. */
export type Lang = 'id' | 'en' | 'zh'
export const langOf = (c: Ctx): Lang => { const l = c.req.header('x-lang'); return l === 'en' || l === 'zh' ? l : 'id' }
type Isi = { subject: string; text: string }
export type Change = 'sandi' | 'dua-langkah-aktif' | 'dua-langkah-mati' | 'ikat'
type Role = 'admin' | 'petugas' | 'auditor'
type Surat = {
  footer: string
  confirm: (url: string, name?: string) => Isi
  exists: (name: string, url: string) => Isi
  reset: (url: string) => Isi
  review: (org: string, state: 'terverifikasi' | 'ditolak' | 'dibekukan', reason: string, url: string) => Isi
  invite: (org: string, role: Role, url: string) => Isi
  credential: (org: string, title: string, url: string, hasAccount: boolean) => Isi
  changed: (kind: Change, what: string, url: string) => Isi
}
const ID: Surat = {
  footer: 'Surel ini dikirim otomatis oleh VerityChain. Kami tidak pernah meminta kata sandimu.',
  confirm: (url, name) => ({ subject: 'Konfirmasi surelmu', text: `${name ? `Halo ${name},\n\n` : ''}Buka tautan ini untuk mengaktifkan akunmu:\n${url}\n\nTautan berlaku 24 jam.` }),
  exists: (name, url) => ({ subject: 'Kamu sudah punya akun VerityChain', text: `Halo ${name},\n\nAda yang mencoba mendaftar dengan surel ini, padahal akunmu sudah ada. Kalau itu kamu, masuk di ${url}. Kalau bukan, abaikan surel ini.` }),
  reset: (url) => ({ subject: 'Atur ulang kata sandi', text: `Buka tautan ini untuk membuat kata sandi baru:\n${url}\n\nTautan berlaku 1 jam. Kalau kamu tidak memintanya, abaikan surel ini.` }),
  review: (org, state, reason, url) => { const v = { terverifikasi: 'disetujui', ditolak: 'ditolak', dibekukan: 'dibekukan' }[state]; return { subject: `${org} ${v}`, text: `Organisasi ${org} telah ${v} oleh pengelola VerityChain.\n\nAlasan: ${reason}\n\n${url}` } },
  invite: (org, role, url) => ({ subject: `Undangan bergabung dengan ${org}`, text: `Kamu diundang sebagai ${role} di ${org}.\n\nMasuk atau daftar dengan surel ini, lalu buka:\n${url}\n\nUndangan berlaku 7 hari.` }),
  credential: (org, title, url, has) => ({ subject: `${org} mengirim kredensial untukmu`, text: `${org} menerbitkan "${title}" untukmu di VerityChain.\n\n${has ? 'Lihat di dompetmu' : 'Buat akun dengan alamat surel ini untuk menerimanya'}: ${url}` }),
  changed: (kind, what, url) => { const v = { sandi: 'Kata sandimu diganti', 'dua-langkah-aktif': 'Verifikasi dua langkah diaktifkan', 'dua-langkah-mati': 'Verifikasi dua langkah dimatikan', ikat: 'Kredensial diikat ke perangkat' }[kind]; return { subject: v, text: `${v} di akun VerityChain-mu${what ? `: "${what}"` : ''}.\n\nKalau itu kamu, tidak perlu melakukan apa-apa. Kalau bukan, segera ganti kata sandi dan keluarkan perangkat yang tidak kamu kenal:\n${url}` } },
}
const EN: Surat = {
  footer: 'This email was sent automatically by VerityChain. We never ask for your password.',
  confirm: (url, name) => ({ subject: 'Confirm your email', text: `${name ? `Hello ${name},\n\n` : ''}Open this link to activate your account:\n${url}\n\nThe link is valid for 24 hours.` }),
  exists: (name, url) => ({ subject: 'You already have a VerityChain account', text: `Hello ${name},\n\nSomeone tried to sign up with this email, but you already have an account. If that was you, sign in at ${url}. If not, ignore this email.` }),
  reset: (url) => ({ subject: 'Reset your password', text: `Open this link to create a new password:\n${url}\n\nThe link is valid for 1 hour. If you didn't ask for this, ignore this email.` }),
  review: (org, state, reason, url) => { const v = { terverifikasi: 'approved', ditolak: 'rejected', dibekukan: 'frozen' }[state]; return { subject: `${org} was ${v}`, text: `The organization ${org} was ${v} by the VerityChain operator.\n\nReason: ${reason}\n\n${url}` } },
  invite: (org, role, url) => ({ subject: `Invitation to join ${org}`, text: `You're invited to ${org}. Your role: ${{ admin: 'admin', petugas: 'officer', auditor: 'auditor' }[role]}.\n\nSign in or sign up with this email, then open:\n${url}\n\nThe invitation is valid for 7 days.` }),
  credential: (org, title, url, has) => ({ subject: `${org} sent you a credential`, text: `${org} issued "${title}" to you on VerityChain.\n\n${has ? 'See it in your wallet' : 'Create an account with this email address to receive it'}: ${url}` }),
  changed: (kind, what, url) => { const v = { sandi: 'Your password was changed', 'dua-langkah-aktif': 'Two-step verification was turned on', 'dua-langkah-mati': 'Two-step verification was turned off', ikat: 'A credential was bound to a device' }[kind]; return { subject: v, text: `${v} on your VerityChain account${what ? `: "${what}"` : ''}.\n\nIf that was you, there's nothing to do. If not, change your password now and sign out any device you don't recognize:\n${url}` } },
}
const ZH: Surat = {
  footer: '此邮件由 VerityChain 自动发送。我们绝不会索要你的密码。',
  confirm: (url, name) => ({ subject: '请确认你的邮箱', text: `${name ? `${name}，你好：\n\n` : ''}请打开以下链接激活账户：\n${url}\n\n链接 24 小时内有效。` }),
  exists: (name, url) => ({ subject: '你已有 VerityChain 账户', text: `${name}，你好：\n\n有人尝试用此邮箱注册，但你已有账户。如果是你本人，请在此登录：${url} 。如果不是，请忽略此邮件。` }),
  reset: (url) => ({ subject: '重置密码', text: `请打开以下链接设置新密码：\n${url}\n\n链接 1 小时内有效。如果不是你本人操作，请忽略此邮件。` }),
  review: (org, state, reason, url) => { const v = { terverifikasi: '已获批准', ditolak: '已被拒绝', dibekukan: '已被冻结' }[state]; return { subject: `${org} ${v}`, text: `机构 ${org} ${v}，由 VerityChain 平台管理员处理。\n\n原因：${reason}\n\n${url}` } },
  invite: (org, role, url) => ({ subject: `邀请你加入 ${org}`, text: `你受邀加入 ${org}，角色为${{ admin: '管理员', petugas: '工作人员', auditor: '审计员' }[role]}。\n\n请用此邮箱登录或注册，然后打开：\n${url}\n\n邀请 7 天内有效。` }),
  credential: (org, title, url, has) => ({ subject: `${org} 向你发送了一份凭证`, text: `${org} 在 VerityChain 上向你颁发了“${title}”。\n\n${has ? '在钱包中查看' : '请用此邮箱创建账户以接收凭证'}：\n${url}` }),
  changed: (kind, what, url) => { const v = { sandi: '你的密码已更改', 'dua-langkah-aktif': '两步验证已开启', 'dua-langkah-mati': '两步验证已关闭', ikat: '凭证已绑定到设备' }[kind]; return { subject: v, text: `你的 VerityChain 账户：${v}${what ? `（${what}）` : ''}。\n\n如果是你本人操作，无需处理。如果不是，请立即更改密码并退出不认识的设备：\n${url}` } },
}
export const SURAT: Record<Lang, Surat> = { id: ID, en: EN, zh: ZH }
