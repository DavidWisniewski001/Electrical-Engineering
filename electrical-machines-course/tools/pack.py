"""Build the single-file offline course. Run: python3 tools/pack.py"""
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import re,base64
h=open('index.html',encoding='utf8').read()
rd=lambda f:open(f,encoding='utf8').read()
ff=''
for fam,name,ws in [('Barlow','barlow',(400,500,600)),('Barlow Condensed','barlow-condensed',(600,700))]:
    for w in ws:
        b=base64.b64encode(open(f'fonts/{name}-latin-{w}-normal.woff2','rb').read()).decode()
        ff+=f'@font-face{{font-family:"{fam}";font-weight:{w};src:url(data:font/woff2;base64,{b}) format("woff2")}}\n'
h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>\n','',h); assert n==1
a='<link rel="stylesheet" href="bench.css">'; assert a in h
h=h.replace(a,'<style>\n'+ff+rd('bench.css')+'</style>')
b='<link rel="stylesheet" href="design.css">'; assert b in h
h=h.replace(b,'<style>\n'+rd('design.css')+'</style>')
lic=open('kit-LICENSE.txt').read()
# every language goes in, so the offline file can switch without a connection
t='<script src="i18n.js"></script>'; assert t in h; h=h.replace(t,t+''.join(f'<script src="lang-{l}.js"></script>' for l in ('es','pt','tl')))
for f in ['i18n.js','lang-es.js','lang-pt.js','lang-tl.js','model.js','kit.js','bench.js','content.js','content-more.js','design-model.js','design-bench.js','design-buy.js','design-app.js','app.js']:
    s=re.sub(r'</script',r'<\\/script',rd(f),flags=re.I); assert '</script' not in s.lower()
    if f=='kit.js': s='/*\n'+lic+'*/\n'+s
    t=f'<script src="{f}"></script>'; assert t in h; h=h.replace(t,'<script>\n'+s+'</script>\n')
assert not re.search(r'(src|href)="(?!#|data:)[^"$]+"',h.split('<script>')[0]+h.split('</script>')[-1])
open('electrical-machines-course.html','w',encoding='utf8').write(h); print(len(h)//1024,'KB')
