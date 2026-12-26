"""The picture with one tile per lesson. Run it in this folder after: python3 film.py showcase feed"""
import sys,base64,subprocess
sys.path.insert(0,'.')
import film
from scenes import SHOWCASE as S, LESSONS_ALL as A
from playwright.sync_api import sync_playwright
t=''
for i,(slug,sc,line,name,st) in enumerate(S['apps']):
    j=subprocess.run(['ffmpeg','-v','error','-ss','1.8','-i',f'/tmp/promo/{slug}-feed-show{i}.mp4','-frames:v','1','-vf','crop=1080:720:0:330','-f','image2pipe','-c:v','mjpeg','-q:v','2','-'],capture_output=True).stdout
    L=A[slug]; t+=f"<div style='background:{L['bg']};color:{L['ink']}'><p>{line.replace('<br>',' ')}</p><img src=data:image/jpeg;base64,{base64.b64encode(j).decode()}></div>"
t+="<div style='background:#17181a;color:#fff' class=e><p>11 free<br>lessons</p></div>"
h=f"<style>{film.FONTS}body{{margin:0;width:1080px;height:1350px;background:#d92b1f;color:#fff;font-family:Promo;font-weight:600}}h1{{margin:0;padding:48px 48px 30px;font-size:112px;line-height:.96;letter-spacing:-.02em}}main{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:0 48px}}main div{{border-radius:12px;overflow:hidden;height:238px;display:flex;flex-direction:column;justify-content:space-between}}p{{margin:0;padding:12px 14px 9px;font-size:29px;line-height:1;white-space:nowrap}}img{{width:100%;height:190px;object-fit:cover;display:block}}.e{{justify-content:center!important}}.e p{{font-size:60px;padding:0 22px}}</style><h1>Don’t read it.<br>Break it.</h1><main>{t}</main>"
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1080,'height':1350}); g.set_content(h); g.wait_for_timeout(400); g.screenshot(path='../../promo/facebook-1-break-the-textbook.png')
