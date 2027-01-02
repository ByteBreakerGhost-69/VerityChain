"""log.json + mentah.mjpg -> MP4 1920x1080, teks di bilah bawah, tanpa audio; juga SRT, naskah, dan daftar bab."""
import json,subprocess,bisect,sys
import os; T=os.path.dirname(os.path.abspath(__file__))+'/'; L=json.load(open(T+'log.json',encoding='utf8')); B=L['bingkai']; ts=[b[0] for b in B]; END=L['akhir']; FPS=30
teks=[[a,(L['teks'][i+1][0] if i+1<len(L['teks']) else END)-.05,s] for i,(a,s) in enumerate(L['teks'])]
def w(t): return f'{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}'
def srt(t): m=round(t*1000); return f'{m//3600000:02d}:{m//60000%60:02d}:{m//1000%60:02d},{m%1000:03d}'
open(T+'tur.srt','w',encoding='utf8').write('\n'.join(f'{i}\n{srt(a)} --> {srt(b)}\n{s}\n' for i,(a,b,s) in enumerate(teks,1)))
H='[Script Info]\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n'
H+='Style: T,Segoe UI Semibold,41,&H00FFFFFF,&H0,&H0,&H0,0,0,0,0,100,100,0,0,1,0,0,4,172,330,0,1\nStyle: B,Segoe UI Semibold,25,&H004DC9FF,&H0,&H0,&H0,0,0,0,0,100,100,0,0,1,0,0,6,0,48,0,1\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n'
for a,b,s in teks: H+=f'Dialogue: 0,{w(a)},{w(b)},T,,0,0,0,,{{\\pos(172,1012)\\fad(160,120)}}{s}\n'
bab=L['bab']
for i,(a,s) in enumerate(bab): H+=f'Dialogue: 0,{w(a)},{w(bab[i+1][0] if i+1<len(bab) else END)},B,,0,0,0,,{{\\pos(1872,1012)\\fad(200,120)}}{s}\n'
open(T+'tur.ass','w',encoding='utf8').write(H)
print('durasi',round(END,1),'bingkai/detik gerak',round(len(B)/END,1)); [print(f'{int(a//60):02d}:{int(a%60):02d}',s) for a,s in bab]
luar=[round(a[1]-a[0],1) for a in teks if a[1]-a[0]<1.1+len(a[2])/19]; print('teks terlalu singkat:',luar)
if len(sys.argv)>1 and sys.argv[1]=='teks': sys.exit()
F=(f"[0:v]scale=1920:936:flags=lanczos,setsar=1,pad=1920:1080:0:0:0x1b1036[a];[a][1:v]overlay=34:964:shortest=1[b];color=0xff7a59:s=1920x6:r={FPS}[p];[b][p]overlay=x='-1920+1920*t/{END:.3f}':y=936:shortest=1[c];[c]ass=tur.ass,format=yuv420p[v]")
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','mjpeg','-framerate',str(FPS),'-i','-','-loop','1','-framerate',str(FPS),'-i','hantu-kecil.png','-filter_complex',F,'-map','[v]','-t',f'{END:.3f}','-r',str(FPS),'-c:v','libx264','-preset','veryfast','-crf','13','-pix_fmt','yuv420p','master.mp4'],stdin=subprocess.PIPE,cwd=T)
f=open(T+'mentah.mjpg','rb'); n=int(END*FPS); last=-1; buf=b''
for i in range(n):
    j=max(0,bisect.bisect_right(ts,i/FPS+1e-6)-1)
    if j!=last: f.seek(B[j][1]); buf=f.read(B[j][2]); last=j
    p.stdin.write(buf)
p.stdin.close(); p.wait()
