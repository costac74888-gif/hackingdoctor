#!/usr/bin/env python3
"""index.html의 라이트 CSS에서 다크 모드 CSS(html.dark ...)를 자동 생성해 마커 사이에 삽입한다.
사용: python3 tools/gen_dark.py  (CSS를 고친 뒤 다시 실행)"""
import re,colorsys,sys
P='index.html'
S=open(P,encoding='utf-8').read()
A='/* ===== 다크 모드 자동생성 시작 ===== */';B='/* ===== 다크 모드 자동생성 끝 ===== */'
S=re.sub(re.escape(A)+r'.*?'+re.escape(B)+r'\n?','',S,flags=re.S)
m=re.search(r'<style>(.*?)</style>',S,re.S)
css=max(re.findall(r'<style>(.*?)</style>',S,re.S),key=len)
PROPS=re.compile(r'^(color|background|background-color|background-image|border|border-top|border-bottom|border-left|border-right|border-color|outline|outline-color|fill|stroke|text-decoration-color|caret-color|accent-color)$')
def inv(h):
    h=h.lstrip('#')
    if len(h)==3:h=''.join(c*2 for c in h)
    r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    hh,l,s=colorsys.rgb_to_hls(r,g,b)
    nl=1-l
    nl=min(max(nl,0.09),0.94)
    s=s*0.85
    r,g,b=colorsys.hls_to_rgb(hh,nl,s)
    return '#%02X%02X%02X'%(round(r*255),round(g*255),round(b*255))
def lum(h):
    h=h.lstrip('#')
    if len(h)==3:h=''.join(c*2 for c in h)
    r,g,b=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return colorsys.rgb_to_hls(r,g,b)[1]
HEX=r'#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b'
def conv(v,keep_white=False,keep_dark=False):
    def f(m):
        h=m.group(0);l=lum(h)
        if keep_white and l>0.9:return h
        if keep_dark and l<0.4:return h
        return inv(h)
    return re.sub(HEX,f,v)
def decls(body):
    out=[]
    for d in re.split(r';(?![^()]*\))',body):
        if ':' not in d:continue
        k,v=d.split(':',1);k=k.strip();v=v.strip()
        if PROPS.match(k) and re.search(r'#[0-9A-Fa-f]{3,6}\b',v):
            isbg=k.startswith('background')
            out.append(k+':'+conv(v.replace('!important','').strip(),keep_white=(k in('color','fill','stroke')),keep_dark=isbg)+'!important')
        elif k.startswith('--') and k in('--teal','--teal2','--red','--blue'):
            continue
        elif k.startswith('--') and re.search(r'#[0-9A-Fa-f]{3,6}\b',v):
            out.append(k+':'+conv(v))
    return out
def sel(s):
    parts=[x.strip() for x in s.split(',')]
    res=[]
    for x in parts:
        if x in(':root','html'):res.append('html.dark')
        elif x.startswith(':root') :res.append('html.dark'+x[5:])
        else:res.append('html.dark '+x)
    return ','.join(res)
def walk(text):
    out=[];i=0
    while i<len(text):
        j=text.find('{',i)
        if j<0:break
        head=text[i:j].strip()
        # find matching brace
        d=1;k=j+1
        while k<len(text) and d:
            if text[k]=='{':d+=1
            elif text[k]=='}':d-=1
            k+=1
        body=text[j+1:k-1]
        i=k
        head=re.sub(r'/\*.*?\*/','',head,flags=re.S).strip()
        if head.startswith('@media'):
            inner=walk(body)
            if inner:out.append(head+'{'+inner+'}')
        elif head.startswith('@'):continue
        else:
            ds=decls(body)
            if ds:out.append(sel(head)+'{'+';'.join(ds)+'}')
    return '\n'.join(out)
dark=walk(css)
extra="html.dark .tabbar,html.dark .topbar,html.dark header.top{background:rgba(16,28,32,.96)!important}html.dark .tabbar a,html.dark .tabbar button{color:#9FB3BB}html.dark .tabbar .on{color:#5EEAD4}html.dark .lounge a,html.dark .lounge a *{color:#0B1F2A!important}html.dark{color-scheme:dark}html.dark .card a:not(.btn):not(.tile),html.dark .note a,html.dark .muted a,html.dark footer a{color:#5EEAD4}html.dark img{filter:brightness(.92)}html.dark body{background:#0E1A1E}"
block=A+'\n'+dark+'\n'+extra+'\n'+B+'\n'
S=S.replace('</style>',block+'</style>',1) if False else S
# insert before the last </style> of the largest style block
idx=S.rfind('</style>',0,S.find(css)+len(css)+10)
S=S[:idx]+block+S[idx:]
open(P,'w',encoding='utf-8').write(S)
print('dark rules',dark.count('}'),'bytes',len(block))
