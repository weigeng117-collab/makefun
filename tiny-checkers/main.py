import json,os,http.client
from urllib.parse import urlsplit

# A1 is bit zero. Direction masks prevent wraparound.
B=0xAA55AA55AA55AA55
A=0x0101010101010101
H=A<<7
D=((7,~A),(9,~H),(-7,~H),(-9,~A))
N={1<<i:chr(97+i%8)+str(1+i//8) for i in range(64) if B>>i&1}
END=(0xFF<<56,255)
HOME=(255,255<<56)
ADV=(0xFFFF<<40,0xFFFF<<8)
NEAR=(255<<48,255<<8)
MID=0x003C3C3C3C3C0000
EDGE=(A|H|255|255<<56)&B
C=int.bit_count

def sh(x,d):
 return x<<d if d>0 else x>>-d

def moves(p,o,k,s,root=False,leaf=False):
 e=B&~(p|o)
 v=[(p if s==i//2 else p&k,d,m) for i,(d,m) in enumerate(D)]
 out=[]
 def jump(p,o,k,b,t,path):
  e=B&~(p|o|b)
  more=False
  for d,m in (D if t else D[2*s:2*s+2]):
   a=sh(b&m,d)&o
   z=sh(a&m,d)&e
   if z:
    more=True
    u=t or z&END[s]
    n=path+N[z] if root else ''
    if u and not t:out.append((p|z,o^a,k&~a|z,0,n))
    else:jump(p,o^a,k&~a,z,t,n)
  if not more:out.append((p|b,o,k|(b if t else 0),0,path))
 for x,d,m in v:
  x&=sh(sh(e,-d)&m&o,-d)&m
  while x:
   b=x&-x;x^=b
   a=sh(b,d);z=sh(a,d);t=k&b
   n=N[b]+N[z] if root else ''
   if not t and z&END[s]:out.append((p^b|z,o^a,k&~a|z,0,n))
   else:jump(p^b,o^a,k&~(a|b),z,t,n)
 if out:return out
 for x,d,m in v:
  x&=sh(e,-d)&m
  if x and leaf:return True
  while x:
   b=x&-x;x^=b;z=sh(b,d)
   t=k^b^z if k&b else k|z&END[s]
   out.append((p^b|z,o,t,1,N[b]+N[z] if root else ''))
 return out

def value(p,o,k,s,q):
 a=p&~k;b=o&~k
 n=C(p)+C(o)
 v=100*(C(p)-C(o))+(113-n)*(C(p&k)-C(o&k))
 v+=18*(C(a&NEAR[s])-C(b&NEAR[1-s]))+7*(C(a&ADV[s])-C(b&ADV[1-s]))
 v+=6*(C(p&MID)-C(o&MID))+5*(C(a&HOME[s])-C(b&HOME[1-s]))
 v+=4*(C(o&k&EDGE)-C(p&k&EDGE))
 return v*(60-max(0,q-17))//60+3

class Cut(Exception):pass

def choose(pos,legal,limit,ply):
 z,t,q=pos.split();s=int(t=='w');q=int(q)
 p=sum(b for b,c in zip(N,z) if c.lower()==t)
 o=sum(b for b,c in zip(N,z) if c!='.' and c.lower()!=t)
 k=sum(b for b,c in zip(N,z) if c.isupper())
 mm=[m for m in moves(p,o,k,s,True) if m[4] in legal]
 if {m[4] for m in mm}!=set(legal):raise ValueError('move mismatch')
 left=limit;tt={}
 def search(p,o,k,s,q,d,a,b,h):
  nonlocal left
  left-=1
  if left<0:raise Cut
  if q>=40:return 0
  if not p:return h-30000
  if not o:return 30000-h
  key=p,o,k,s,q,max(0,h+ply-360)
  r=tt.get(key) if d>0 else None
  if r and r[0]>=d:
   v=r[1]-h*(int(r[1]>29000)-int(r[1]<-29000))
   if r[2]==0 or r[2]>0 and v>=b or r[2]<0 and v<=a:return v
  ls=moves(p,o,k,s,leaf=d<=0)
  if not ls:return h-30000
  if h+ply>=400:return 0
  if ls is True:return value(p,o,k,s,q)
  if d>0 and len(ls)>1 and not ls[0][3]:ls.sort(key=lambda m:C(m[1]))
  if r:
   m=r[3]
   if m in ls:ls.remove(m);ls.insert(0,m)
  best=-31000;old=a
  for m in ls:
   x,y,z,c,_=m
   v=-search(y,x,z,1-s,(q+1)*c,d-1,-b,-a,h+1)
   if v>best:best=v;pv=m
   if v>a:a=v
   if a>=b:break
  if d>0:tt[key]=(d,best+h*(int(best>29000)-int(best<-29000)),(best>=b)-(best<=old),pv)
  return best
 answer=mm[0][4]
 try:
  for d in range(1,33):
   a=-31000
   for x,y,z,c,m in mm:
    v=-search(y,x,z,1-s,(q+1)*c,d-1,-31000,-a,1)
    if v>a:a=v;pv=m
   answer=pv
   mm.sort(key=lambda m:m[4]!=pv)
   if abs(a)>29000:break
 except Cut:pass
 return answer,limit-max(0,left)

def run():
 u=urlsplit(os.environ['MAKEFUN_ENV_URL'])
 h=(http.client.HTTPSConnection if u.scheme=='https' else http.client.HTTPConnection)(u.netloc)
 def post(route,body):
  h.request('POST',u.path.rstrip('/')+route,json.dumps(body),{'Content-Type':'application/json'})
  return json.loads(h.getresponse().read())
 while True:
  g=post('/game',{});spent=0
  if g['status']=='done':return
  while g['status']=='your_move':
   ls=g['legal_moves'];p=g['plies'];m=ls[0]
   if len(ls)>1:
    cap=min(28000 if p<80 else 14000, max(600,790000-spent))
    m,n=choose(g['position'],ls,cap,p);spent+=n
   g=post('/move',{'game':g['game'],'move':m})

if __name__=='__main__':run()
