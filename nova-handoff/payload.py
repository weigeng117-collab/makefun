import json,os,http.client
from urllib.parse import urlsplit
S,J=[],[]
for q in range(32):
 r,f=q>>2,(q&3)<<1|q>>2&1;a,b=[],[]
 for dr,df in((1,-1),(1,1),(-1,-1),(-1,1)):
  r1,f1=r+dr,f+df;a.append(r1*4+(f1>>1)if 0<=r1<8 and 0<=f1<8 else-1)
  r2,f2=r1+dr,f1+df;b.append(r2*4+(f2>>1)if 0<=r2<8 and 0<=f2<8 else-1)
 S.append(a);J.append(b)
N={i:'abcdefgh'[(i&3)<<1|i>>2&1]+str((i>>2)+1)for i in range(32)}
E=(0xF0000000,15);C=int.bit_count
NEAR=(0x0F000000,0xF0);ADV=(0x00FF0000,0xFF0);MID=0x00FFFF00;HOME=(15,0xF0000000);EDGE=0x81818181
def gen(u,t,k,s,root=0,leaf=0):
 e=(~(u|t))&0xFFFFFFFF;o=[]
 def go(u,t,k,q,king,p,x):
  m=0;lo,hi=(0,4)if king else((0,2)if s==0 else(2,4));f=(~(u|t|x))&0xFFFFFFFF
  for d in range(lo,hi):
   mid,land=S[q][d],J[q][d]
   if mid<0 or land<0:continue
   mb,lb=1<<mid,1<<land
   if(t&mb)and(f&lb):
    m=1;nk=k&~mb;np=p+N[land]if root else p
    if(not king)and(lb&E[s]):o.append((u|lb,t&~x&~mb,(nk|lb)&0xFFFFFFFF,0,np))
    else:go(u,t&~mb,nk,land,king,np,x|mb)
  if not m:
   bb=1<<q;o.append((u|bb,t&~x,(k|(bb if king else 0))&0xFFFFFFFF,0,p))
 for king in(0,1):
  x=(u&k)if king else(u&~k);lo,hi=(0,4)if king else((0,2)if s==0 else(2,4))
  while x:
   b=x&-x;x^=b;q=b.bit_length()-1
   for d in range(lo,hi):
    mid,land=S[q][d],J[q][d]
    if mid<0 or land<0:continue
    mb,lb=1<<mid,1<<land
    if(t&mb)and(e&lb):
     p=N[q]+N[land]if root else''
     u2,t2,k2=u^b,t^mb,k&~mb&~b
     if(not king)and(lb&E[s]):o.append((u2|lb,t2,(k2|lb)&0xFFFFFFFF,0,p))
     else:go(u2,t2,k2,land,king,p,mb)
 if o:return o
 for king in(0,1):
  x=(u&k)if king else(u&~k);lo,hi=(0,4)if king else((0,2)if s==0 else(2,4))
  while x:
   b=x&-x;x^=b;q=b.bit_length()-1
   for d in range(lo,hi):
    to=S[q][d]
    if to<0:continue
    tb=1<<to
    if not(e&tb):continue
    if leaf:return 1
    pr=(not king)and(tb&E[s]);k2=(k^b^tb)if king else(k|tb if pr else k)
    o.append(((u^b|tb)&0xFFFFFFFF,t,k2&0xFFFFFFFF,1,N[q]+N[to]if root else''))
 return o
def val(u,t,k,s,q):
 um,tm=u&~k,t&~k;n=C(u)+C(t)
 v=100*(C(u)-C(t))+(120-n)*(C(u&k)-C(t&k))
 v+=18*(C(um&NEAR[s])-C(tm&NEAR[1-s]))+8*(C(um&ADV[s])-C(tm&ADV[1-s]))
 v+=6*(C(u&MID)-C(t&MID))+5*(C(um&HOME[s])-C(tm&HOME[1-s]))+4*(C(t&k&EDGE)-C(u&k&EDGE))
 return v*(60-max(0,q-16))//60
class Cut(Exception):pass
def choose(pos,legal,limit,ply):
 z,t,q=pos.split();s=int(t=='w');q=int(q)
 u=them=kings=0
 for i,c in enumerate(z):
  if c=='.':continue
  b=1<<i
  if c.lower()==t:u|=b
  else:them|=b
  if c.isupper():kings|=b
 mm=[m for m in gen(u,them,kings,s,1)if m[4]in legal]
 if{m[4]for m in mm}!=set(legal):raise ValueError('bad moves')
 if len(mm)==1:return mm[0][4],0
 left=limit;tt={};K=[[-1,-1]for _ in range(96)];H=[0]*1024
 def cd(u,nu):return((u&~nu).bit_length()-1)*32+(nu&~u).bit_length()-1
 def search(u,t,k,s,q,d,a,b,h):
  nonlocal left;left-=1
  if left<0:raise Cut
  if q>=40 or h+ply>=400:return 0
  if not u:return h-30000
  if not t:return 30000-h
  key=u,t,k,s,q;hit=tt.get(key)if d>0 else None
  if hit and hit[0]>=d:
   v=hit[1]-h*((hit[1]>29000)-(hit[1]<-29000));f=hit[2]
   if f==0 or f>0 and v>=b or f<0 and v<=a:return v
  ms=gen(u,t,k,s,leaf=d<=0)
  if not ms:return h-30000
  if ms==1:return val(u,t,k,s,q)
  ms=list(ms)
  if d>0 and len(ms)>1:
   def sco(m):
    nu,nt,nk,c,_=m;sc=0
    if hit and m[:4]==hit[3][:4]:sc+=1000000
    if c==0:sc+=20000+250*(C(t)-C(nt))+100*C((t&k)&~nt)+(500 if(nk&~k)&nu else 0)
    else:
     c0=cd(u,nu);sc+=(9000 if c0==K[h][0]else 7000 if c0==K[h][1]else 0)+H[c0]
    return sc
   ms.sort(key=sco,reverse=1)
  best,pv,old=-31000,ms[0],a
  for m in ms:
   nu,nt,nk,c,_=m
   v=-search(nt,nu,nk,1-s,0 if c==0 else q+1,d-1,-b,-a,h+1)
   if v>best:best,pv=v,m
   if v>a:a=v
   if a>=b:
    if c:
     c0=cd(u,nu)
     if K[h][0]!=c0:K[h][1]=K[h][0];K[h][0]=c0
     H[c0]=min(H[c0]+d*d,100000)
    break
  if d>0:tt[key]=(d,best+h*((best>29000)-(best<-29000)),(best>=b)-(best<=old),pv)
  return best
 ans=mm[0][4]
 try:
  for d in range(1,48):
   a=-31000;bm=mm[0]
   for m in mm:
    nu,nt,nk,c,_=m
    v=-search(nt,nu,nk,1-s,0 if c==0 else q+1,d-1,-31000,-a,1)
    if v>a:a,bm=v,m
   ans=bm[4];mm.sort(key=lambda m:m[4]!=ans)
   if abs(a)>29000:break
 except Cut:pass
 return ans,limit-max(0,left)
def run():
 u=urlsplit(os.environ['MAKEFUN_ENV_URL'])
 h=(http.client.HTTPSConnection if u.scheme=='https'else http.client.HTTPConnection)(u.netloc)
 def post(r,b):
  h.request('POST',u.path.rstrip('/')+r,json.dumps(b),{'Content-Type':'application/json'})
  return json.loads(h.getresponse().read())
 while 1:
  g=post('/game',{});sp=0
  if g['status']=='done':return
  while g['status']=='your_move':
   ls=g['legal_moves'];p=g['plies'];m=ls[0]
   if len(ls)>1:
    cap=min(48000 if p<100 else 22000,max(800,1800000-sp))
    m,n=choose(g['position'],ls,cap,p);sp+=n
   g=post('/move',{'game':g['game'],'move':m})
if __name__=='__main__':run()
