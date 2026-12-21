"""Cuadrantes sintéticos con la plantilla oficial: calendarios al azar, varias tipografías, tamaños y calidades. Sirven para entrenar y probar la lectura.
Uso, en una carpeta de trabajo: python3 …/cuadrantes-sinteticos.py CARPETA_CON_LAS_IMAGENES_REALES (im-002.png, im-006.png, q-05.png, pA.jpg y pB.jpg; no se publican)."""
import cv2,numpy as np,json,calendar,random,sys,os
from PIL import Image,ImageDraw,ImageFont
FT='/usr/share/fonts/truetype/'
F=[(FT+'dejavu/DejaVuSans.ttf',FT+'dejavu/DejaVuSans-Bold.ttf'),(FT+'dejavu/DejaVuSansCondensed.ttf',FT+'dejavu/DejaVuSansCondensed-Bold.ttf'),(FT+'liberation/LiberationSans-Regular.ttf',FT+'liberation/LiberationSans-Bold.ttf'),(FT+'liberation/LiberationSansNarrow-Regular.ttf',FT+'liberation/LiberationSansNarrow-Bold.ttf'),(FT+'crosextra/Carlito-Regular.ttf',FT+'crosextra/Carlito-Bold.ttf')]
import subprocess
for fam in ('Fira Sans','FreeSans','Open Sans'):
    q=[subprocess.run(['fc-match','-f','%{file}',fam+':style='+st],capture_output=True,text=True).stdout for st in ('Regular','Bold')];F.append(tuple(q))
VAC=[(255,242,0),(51,174,230),(146,208,80),(255,192,45),(160,64,130),(247,163,176),(100,100,255),(0,155,0),(255,50,150),(255,155,0)]
def hoja(y,tit,ref,vac,fnt,esc,rng):
    a=int(44*esc);h=int(28*esc);lab=int(160*esc);W=lab+37*a+int(60*esc);H=h+12*5*h+int(80*esc)
    im=Image.new('RGB',(W,H),'white');d=ImageDraw.Draw(im);x0=int(30*esc);yy=int(30*esc)
    f1=ImageFont.truetype(fnt[1],int(h*rng.uniform(.72,.86)));f2=ImageFont.truetype(fnt[rng.random()<.15],int(h*rng.uniform(.68,.8)))
    lin=(rng.randint(20,90),)*3;R=(238,45,45) if rng.random()<.5 else (255,0,0)
    def cel(c,r,t,f,bg,fg,span=1):
        X=x0+lab+c*a;Y=yy+r*h;d.rectangle([X,Y,X+a*span,Y+h],fill=bg,outline=lin)
        if t:d.text((X+a*span/2,Y+h/2),t,font=f,fill=fg,anchor='mm')
    for c in range(37):cel(c,0,['L','M','MX','J','V','S','D'][c%7],f1,R if c%7>4 else 'white','white' if c%7>4 else 'black')
    i=0;neg={(1,1),(1,6),(3,19),(3,20),(12,24),(12,25),(12,31)}
    for m in range(1,13):
        s=calendar.weekday(y,m,1);n=calendar.monthrange(y,m)[1];r=1+(m-1)*5
        for k in range(5):d.rectangle([x0,yy+(r+k)*h,x0+lab,yy+(r+k+1)*h],fill=(178,178,178) if k==0 else 'white',outline=lin)
        d.text((x0+4,yy+(r+.5)*h),calendar.month_name[m].upper(),font=f1,fill='black',anchor='lm')
        for c in range(37):
            q=c-s;den=0<=q<n;red=c%7>4;bl=den and (m,q+1) in neg;bg='black' if bl else R if red else 'white';fg='white' if bl or red else 'black'
            cel(c,r,str(q+1) if den else '',f1,bg if (bl or red) else (178,178,178),fg)
            cel(c,r+1,tit[i+q] if den else '',f1,bg,fg);cel(c,r+2,(ref[i+q] or '') if den else '',f2,bg,fg)
            cel(c,r+3,'',f1,bg,fg);cel(c,r+4,'',f1,bg,fg)
        for t,p,u in vac:
            p2=max(p,i);u2=min(u,i+n-1)
            if p2<=u2:cel(p2-i+s,r+3+(ord(t)%2),'Vac-'+t if u2-p2>2 else '',f1,VAC['ABCDEF'.index(t)+(4 if y%2 else 0)],'black',u2-p2+1)
        i+=n
    return cv2.cvtColor(np.array(im),cv2.COLOR_RGB2BGR)
def azar(rng,y):
    n=366 if calendar.isleap(y) else 365;tit=[];vac=[]
    for j in range(18):a=5+j*20;vac.append(('ABCDEF'[j%6],a,a+rng.choice([7,10])))
    ult={t:-9 for t in 'ABCDEF'}
    for i in range(n):
        c=[t for t in 'ABCDEF' if not any(v[0]==t and v[1]<=i<=v[2] for v in vac) and i-ult[t]>2];c.sort(key=lambda t:ult[t]+rng.random()*2);t=c[0];tit.append(t);ult[t]=i
    ref=[]
    for i in range(n):
        o=[t for t in 'ABCDEF' if t!=tit[i] and not any(v[0]==t and v[1]<=i<=v[2] for v in vac)];ref.append(rng.choice(o).lower()+rng.choice('12345')+rng.choice('123') if rng.random()<.8 else None)
    return ''.join(tit),ref,vac
def dump(im,n):
    r=cv2.cvtColor(im,cv2.COLOR_BGR2RGBA);open(n+'.raw','wb').write(np.array(r.shape[1::-1],np.uint32).tobytes()+r.tobytes())
def estropea(im,rng,s=None):
    s=s or rng.choice([.5,.55,.65,.8,1,1.25]);im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC)
    if rng.random()<.35:im=cv2.GaussianBlur(im,(0,0),rng.uniform(.3,.8))
    if rng.random()<.7:im=cv2.imdecode(cv2.imencode('.jpg',im,[1,rng.randint(45,92)])[1],1)
    if rng.random()<.3:im=np.clip(im.astype(np.float32)*rng.uniform(.85,1.05)+rng.uniform(-10,8),0,255).astype(np.uint8)
    return im
if __name__=='__main__':
    rng=random.Random(5);man=[]
    D=os.path.join(sys.argv[1],'')
    reales={'ap':['im-002.png','im-006.png'],'p26':['q-05.png'],'pa':['pA.jpg'],'pb':['pB.jpg']}
    for k,fs in reales.items():
        for v in range(9):
            r=[]
            for j,f in enumerate(fs):
                im=cv2.imread(D+f)
                if v:
                    esc=[None,.9,.75,.6,.5,1.2,1.4,.68,.82][v]; esc*= {'ap':1,'p26':1.35,'pa':1.5,'pb':1.5}[k]; im=estropea(im,rng,max(.45,esc))
                n=f'e_{k}_{v}_{j}';dump(im,n);r.append(n)
            man.append({'src':k,'v':v,'f':r})
    for v in range(130):
        y=rng.randint(2024,2033);t,r,vac=azar(rng,y);f=F[1] if v%2 else F[(v//2)%len(F)];im=hoja(y,t,r,vac,f,rng.choice([.7,.85,1]),rng)
        im=cv2.resize(im,None,fx=rng.uniform(.8,1.12),fy=1,interpolation=cv2.INTER_AREA);im=estropea(im,rng,rng.choice([.6,.7,.85,1,1.2]));n=f'e_s_{v}'
        if v%3==0:im=cv2.resize(cv2.resize(im,None,fx=.62,fy=.62,interpolation=cv2.INTER_AREA),None,fx=1.5,fy=1.5,interpolation=cv2.INTER_CUBIC)
        dump(im,n);man.append({'src':'sint','v':v,'f':[n],'anyo':y,'titular':t,'refuerzo':r,'font':v%5,'vac':vac})
    json.dump(man,open('man.json','w'))
