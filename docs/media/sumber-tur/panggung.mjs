// Server lokal sementara berisi data contoh. Tidak menyentuh server/data maupun produksi.
import { spawn, spawnSync } from 'node:child_process'; import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { randomUUID, randomBytes } from 'node:crypto'
const S=new URL('../../../server', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'),PORT=process.argv[2]??'8898',WEB='http://localhost:'+PORT,DATA=mkdtempSync(path.join(os.tmpdir(),'vc-panggung-')),SANDI='Contoh-'+randomBytes(9).toString('base64url')
const env={...process.env,NODE_ENV:'development',PORT,APP_ORIGIN:WEB,DATA_DIR:DATA,DATABASE_URL:'',SMTP_URL:'',CONTACT_WHATSAPP:'6287724256442',CONTACT_WECHAT_ID:'wxid_47ixv1adqcc522',CONTACT_TELEGRAM:'@Liang_zhe_ming',CONTACT_EMAIL:'yasyfinance.9@gmail.com',CONTACT_GITHUB:'ByteBreakerGhost-69',CONTACT_LINKEDIN:'https://www.linkedin.com/in/maulana-yasyfa-u-al-azhiim-yudho-leksono-95649a376'}
let srv; const jeda=(n)=>new Promise(r=>setTimeout(r,n)),nyala=async()=>{srv=spawn(process.execPath,['src/main.ts'],{cwd:S,env,stdio:['ignore','ignore','inherit']});for(let i=0;i<200;i++){if(await fetch(WEB+'/readyz').then(r=>r.ok,()=>false))return;await jeda(200)}throw Error('server')},mati=()=>new Promise(r=>{srv.once('exit',r);srv.kill()})
const klien=()=>{let ck='';const f=async(m,p,b,h={})=>{const r=await fetch(WEB+'/api'+p,{method:m,headers:{origin:WEB,'content-type':'application/json',...(ck&&{cookie:ck}),...h},body:b&&JSON.stringify(b)});const s=r.headers.get('set-cookie');if(s)ck=s.split(';')[0];const d=await r.json();if(!r.ok)throw Error(p+' '+JSON.stringify(d));return d};return{f,ck:()=>ck}}
const token=async(to)=>{for(let i=0;i<150;i++){let fs=[];try{fs=readdirSync(DATA+'/surel')}catch{}for(const x of fs.sort().reverse()){const t=readFileSync(DATA+'/surel/'+x,'utf8');const m=t.includes('Kepada: '+to)&&t.match(/konfirmasi-surel\?token=([\w-]+)/);if(m)return m[1]}await jeda(200)}throw Error('surel '+to)}
const daftar=async(email,name)=>{const c=klien();await c.f('POST','/auth/register',{email,name,password:SANDI,terms:(await(await fetch(WEB+'/api/site')).json()).terms});await c.f('POST','/auth/verify',{token:await token(email),password:SANDI});return c}
await nyala()
const admin=await daftar('admin@contoh.id','Sari Admin'),bos=await daftar('pengelola@contoh.id','Pengelola Contoh'),nara=await daftar('nara@contoh.id','Nara Wibisana')
const o=await admin.f('POST','/orgs',{name:'Akademi Teluk Senja'})
await mati();spawnSync(process.execPath,['src/cli.ts','platform:grant','pengelola@contoh.id'],{cwd:S,env});await nyala()
await bos.f('POST',`/admin/orgs/${o.id}/state`,{state:'terverifikasi',reason:'Dokumen contoh lengkap'})
const t=await admin.f('POST',`/orgs/${o.id}/templates`,{name:'Sertifikat Kompetensi',note:'Uji keahlian kerja',months:24,fields:[['nama','Nama lengkap',true],['bidang','Bidang keahlian',false],['tingkat','Tingkat',false],['skor','Skor ujian',true],['nomor','Nomor peserta',true]].map(([key,label,sensitive])=>({key,label,required:true,sensitive,sample:''}))})
const beri=(email,v)=>admin.f('POST',`/orgs/${o.id}/credentials`,{templateId:t.id,email,values:v},{'idempotency-key':randomUUID()})
const c=await beri('nara@contoh.id',{nama:'Nara Wibisana',bidang:'Pengelasan bawah air',tingkat:'Madya',skor:'88',nomor:'2204-118'})
const d=await beri('nara@contoh.id',{nama:'Nara Wibisana',bidang:'Inspeksi lambung',tingkat:'Dasar',skor:'79',nomor:'2204-204'})
await beri('bayu@contoh.id',{nama:'Bayu Pratama',bidang:'Navigasi pantai',tingkat:'Madya',skor:'91',nomor:'2204-131'})
const pr=await nara.f('POST','/wallet/presentations',{credentialId:c.id,audience:'Galangan Kapal Mentari',purpose:'Lamaran kerja',keys:['bidang','tingkat'],days:30})
await admin.f('POST',`/orgs/${o.id}/credentials/${d.id}/status`,{status:'revoked',reason:'Data peserta keliru'})
writeFileSync(new URL('info.json', import.meta.url),JSON.stringify({WEB,org:o.id,vc:c.id,cabut:d.id,pr:pr.code,admin:admin.ck(),nara:nara.ck(),bos:bos.ck()}))
console.log('siap',WEB); process.on('SIGTERM',()=>srv.kill())
