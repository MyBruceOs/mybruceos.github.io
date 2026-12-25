import csv,numpy as np,random
from PIL import Image,ImageDraw
a=np.fromfile('../m1.bin').reshape(-1,5);r=list(csv.DictReader(open('setups.csv')));random.seed(3)
W,Hh=900,430
im=Image.new('RGB',(W*2,Hh*3),'white');d=ImageDraw.Draw(im)
for k,x in enumerate(random.sample(r,6)):
    ox,oy=(k%2)*W,(k//2)*Hh;j=int(x['j']);i0=min(int(x['i1']),int(x['ei']))-70;i1=j+1  # stops at the fill bar: outcome not shown
    s=a[i0:i1];lo=min(s[:,3].min(),float(x['stop']));hi=max(s[:,2].max(),0);n=len(s);w=(W-70)/n
    Y=lambda p:oy+20+(hi-p)/(hi-lo)*(Hh-40);X=lambda i:ox+(i-i0+.5)*w
    for i,b in enumerate(s):
        c='green' if b[4]>=b[1] else 'red';xx=X(i+i0);d.line((xx,Y(b[2]),xx,Y(b[3])),fill=c);d.rectangle((xx-w*.35,Y(max(b[1],b[4])),xx+w*.35,Y(min(b[1],b[4]))+1),fill=c)
    for f,c in(('lev','orange'),('lim','blue'),('stop','black')):y=Y(float(x[f]));d.line((ox,y,ox+W-70,y),fill=c);d.text((ox+W-68,y-6),f,fill=c)
    I1,I2=int(x['i1']),int(x['i2']);d.line((X(I1),Y(float(x['p1'])),X(I2),Y(float(x['p2']))),fill='purple',width=2)
    d.line((X(int(x['c'])),oy+20,X(int(x['c'])),oy+Hh-20),fill='gray');d.text((ox+5,oy+3),f"{x['day']} side {x['s']} liq {x['ltype']} setup {x['setup']} z{x['ztype']} bias {x['bias']} pos {float(x['pos']):.2f}",fill='black')
im.save('charts.png')
