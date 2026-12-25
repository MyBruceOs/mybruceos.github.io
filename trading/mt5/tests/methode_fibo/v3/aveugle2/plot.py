from lib import *
import re
from PIL import Image,ImageDraw
o=setups(3,.5);r=np.random.default_rng(1);ks=sorted(r.choice(len(o),6,replace=False));W,Hh=900,420;S=[]
for j,k in enumerate(ks):
    q=dict(zip(F_,o[k]));i=int(q['i']);a,b=max(0,int(q['si'])-25),i+15;B=R[a:b];lo=min(B[:,3].min(),q['stop']);hi=B[:,2].max();ox,oy=(j%2)*W,(j//2)*Hh
    X=lambda x:ox+10+(x-a)*(W-20)/(b-a);Y=lambda y:oy+Hh-15-(y-lo)*(Hh-50)/(hi-lo)
    S.append(f'<rect x="{X(a)}" width="{W-20}" y="{Y(min(hi,q["ztop"] if q["s"]>0 else q["zbot"]))}" height="{max(2,Y(max(lo,min(q["zbot"],q["ztop"])))-Y(min(hi,max(q["ztop"],q["zbot"]))))}" fill="#cde"/>')
    w=(W-20)/(b-a)*.6
    for m in range(a,b):
        _,op,h,l,c=R[m];col='#090' if c>=op else '#c00';S.append(f'<line x1="{X(m)}" x2="{X(m)}" y1="{Y(h)}" y2="{Y(l)}" stroke="{col}"/><rect x="{X(m)-w/2}" y="{Y(max(op,c))}" width="{w}" height="{max(1,abs(Y(op)-Y(c)))}" fill="{col}"/>')
    for v,co in((q['limit'],'blue'),(q['stop'],'red'),(q['chlev'],'orange')):S.append(f'<line x1="{X(int(q["xi"]))}" x2="{X(b)}" y1="{Y(v)}" y2="{Y(v)}" stroke="{co}"/>')
    S.append(f'<line x1="{X(q["p1i"])}" y1="{Y(q["p1h"])}" x2="{X(q["p2i"])}" y2="{Y(q["chlev"])}" stroke="purple" stroke-width="2"/><line x1="{X(q["ci"])}" x2="{X(q["ci"])}" y1="{oy+30}" y2="{oy+Hh-15}" stroke="#aaa"/><line x1="{X(i)}" x2="{X(i)}" y1="{oy+30}" y2="{oy+Hh-15}" stroke="#00f" stroke-dasharray="4"/>')
    S.append(f'<text x="{ox+15}" y="{oy+18}" font-size="14">{D.datetime.fromtimestamp(t[i],D.UTC):%F %H:%M} s={q["s"]:.0f} risk={q["risk"]:.2f} loc={q["loc"]:.2f} zone tf{q["ztf"]:.0f} type{q["ztype"]:.0f} nz={q["nz"]:.0f}</text>')

im=Image.new('RGB',(2*W,3*Hh),'white');d=ImageDraw.Draw(im)
for m in re.finditer(r'<(rect|line|text) ([^>]*)>([^<]*)',''.join(S)):
    a=dict(re.findall(r'([\w-]+)="([^"]*)"',m[2]));f=lambda k:float(a[k])
    if m[1]=='rect':d.rectangle([f('x'),f('y'),f('x')+f('width'),f('y')+max(1,f('height'))],fill=a['fill'])
    elif m[1]=='line':d.line([f('x1'),f('y1'),f('x2'),f('y2')],fill=a['stroke'],width=int(a.get('stroke-width',1)))
    else:d.text((f('x'),f('y')-12),m[3],fill='black')
im.save('p.png')
