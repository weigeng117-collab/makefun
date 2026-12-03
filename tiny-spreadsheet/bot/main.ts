import * as fs from 'node:fs'

const [bad,na,div,cycle,unknown,off,numError] =
 'VALUE!,N/A,DIV/0!,CIRC!,NAME?,REF!,NUM!'.split(',').map(s => Symbol('#'+s))
const fail=e => { throw e; }
const err=v => typeof v==='symbol'
const check=v => err(v)?fail(v):v
const finite=n => Number.isFinite(n)?n:fail(numError)
const rank={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5,'%':6}
const address=s => +s.slice(1)*32+s.charCodeAt(0)-65
const isRef=x => typeof x==='string' && /^[A-Z][1-9]\d{0,2}(?::|$)/.test(x)
const literal=s => /^-?\d+(\.\d+)?$/.test(s)?+s :
 s==='TRUE'?true:s==='FALSE'?false:s
const bool=v => typeof v==='string'?check({TRUE:true,FALSE:false}[v.toUpperCase()] ?? bad):!!v
const text=v => typeof v==='number'?String(+v.toPrecision(15)):
 typeof v==='boolean'?v?'TRUE':'FALSE':v ?? ''

function number(v) {
 if (typeof v!=='string') return +v
 const m=/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(%?)$/i.exec(v.trim())
 return m?+m[1]/(m[2]?100:1):fail(bad)
}

function parse(source, deps) {
 const tokens=source.match(/"(?:[^"]|"")*"|[\w.$:]+|<>|<=|>=|\S/g)
 let i=0
 function expr(level=1) {
  const t=tokens[i++]
  let ast=t
  if (t==='(') {
   ast=expr()
   i++
  } else if (t==='+' || t==='-') ast=[t,expr(7)]
  else if (t[0]!=='"') {
   if (tokens[i]==='(') {
    ast=['fn',t.toUpperCase()]
    i++
    if (tokens[i]!==')') do { ast.push(expr()) } while (tokens[i++]===',')
    else i++
   } else {
    ast=t.replaceAll('$','')
    if (isRef(ast)) deps.push(box(ast))
   }
  }
  while (rank[tokens[i]] >= level) {
   const op=tokens[i++]
   ast=op==='%'?[op,ast]:[op,ast,expr(rank[op]+1)]
  }
  return ast
 }
 return expr()
}

function box(ref) {
 if (!isRef(ref)) fail(bad)
 const [a,b=a]=ref.split(':').map(address)
 const x=a%32, y=a>>5, u=b%32, v=b>>5
 return [Math.min(x,u), Math.min(y,v), Math.max(x,u), Math.max(y,v)]
}
function* cells([x,y,u,v]) {
 for (let r=y; r<=v; r++) for (let c=x; c<=u; c++) yield 32*r+c
}

const type=v => ['number','string','boolean'].indexOf(typeof v)
function compare(a,b) {
 a ??= [0,'',false][type(b)] ?? 0
 b ??= [0,'',false][type(a)]
 if (typeof a!==typeof b) return type(a)-type(b)
 if (typeof a==='string') [a,b]=[a.toLowerCase(),b.toLowerCase()]
 return +(a>b)-+(a<b)
}

const sizes={IF:'23',LEN:'1',LEFT:'12',RIGHT:'12',DATE:'3',YEAR:'1',MONTH:'1',DAY:'1',INDEX:'23',MATCH:'23',VLOOKUP:'34'}
const combine={SUM:(a,b)=>a+b,MIN:Math.min,MAX:Math.max}
const parts={YEAR:'FullYear',MONTH:'Month',DAY:'Date'}

function aggregate(name,args,run,get) {
 const count=name==='COUNT', concat=name==='CONCAT'
 const fold=combine[name==='AVERAGE'?'SUM':name]
 if (!fold && !count && !concat) fail(unknown)
 let n=0, result=concat?'':0
 for (const arg of args) try {
  const ref=isRef(arg)
  for (const v of ref?Array.from(cells(box(arg)),get):[run(arg)]) {
   if (count && err(v)) continue
   check(v)
   if (concat) result += text(v)
   else if (ref?typeof v==='number':!count || v!==null) {
    const x=number(v)
    if (fold) result=n?fold(result,x):x
    n++
   }
  }
 } catch (e) { if (!count || !err(e)) throw e; }
 if (name==='AVERAGE') return n?finite(result/n):fail(div)
 if (count) return n
 return name==='SUM'?finite(result):result
}

function call(name,args,run,get) {
 if (!sizes[name]) return aggregate(name,args,run,get)
 if (!sizes[name].includes(args.length)) fail(bad)
 const [a,b,c,d]=args
 const int=arg => Math.trunc(number(run(arg)))
 const at=(x,y) => check(get(y*32+x))
 if (name==='IF') return bool(run(a))?run(b):c?run(c):false
 if (['LEFT','RIGHT','LEN'].includes(name)) {
  const s=text(run(a))
  if (name==='LEN') return s.length
  const n=b?int(b):1
  if (n<0) fail(bad)
  return name==='LEFT'?s.slice(0,n):n?s.slice(-n):''
 }
 if (name==='DATE' || parts[name]) {
  let n
  if (name==='DATE') {
   const y=int(a), m=int(b), day=int(c)
   if (y<1900 || y>9999) fail(numError)
   n=Date.UTC(y,m-1,day)/864e5+25569
  } else n=Math.floor(number(run(a)))
  if (!(n>=61 && n<=2958465)) fail(numError)
  if (name==='DATE') return n
  return new Date((n-25569)*864e5)['getUTC'+parts[name]]() + +(name==='MONTH')
 }
 const index=name==='INDEX', table=name==='VLOOKUP'
 const needle=!index && run(a)
 if (needle===null) fail(na)
 const [x,y,u,v]=box(index?a:b)
 let row=index?int(b):1, col=c && (index || table)?int(c):1
 if (index && !c && y===v && x<u) [row,col]=[1,row]
 const mode=table?!d || bool(run(d)):!index && c?Math.sign(int(c)):1
 if (row<1 || col<1) fail(bad)
 if (--row+y>v || --col+x>u) fail(off)
 if (index) return at(x+col,y+row)
 if (!table && x<u && y<v) fail(na)
 let found=0, pos=0
 for (const id of cells([x,y,table?x:u,v])) {
  pos++
  const val=get(id)
  if (typeof val!==typeof needle || val===null) continue
  const cmp=compare(val,needle)
  if (mode?cmp*mode>0:cmp===0) { if (!mode) found=pos; break; }
  if (mode) found=pos
 }
 if (!found) fail(na)
 return table?at(x+col,y+found-1):found
}

export function evaluate(source) {
 const names=[], trees=[], values=[], edges=[]
 for (const line of source.split('\n')) {
  if (!line) continue
  const [ref,v]=line.split('\t'), id=address(ref)
  if (v[0]==='=') {
   names.push(ref)
   trees[id]=parse(v.slice(1),edges[id]=[])
  } else values[id]=v[0]==="'"?v.slice(1):literal(v)
 }
 const ids=names.map(address)
 for (const id of ids) edges[id]=edges[id].flatMap(box => [...cells(box)]).filter(p => trees[p])
 for (const root of ids) {
  const seen=new Set()
  function visits(id) {
   if (seen.has(id)) return id===root
   seen.add(id)
   return edges[id].some(visits)
  }
  if (visits(root)) values[root]=cycle
 }

 function get(id) {
  if (values[id]===undefined && trees[id]) {
   try { values[id]=run(trees[id]) ?? 0; }
   catch (e) { if (!err(e)) throw e; values[id]=e; }
  }
  return values[id] ?? null
 }

 function run(ast) {
  if (isRef(ast)) return ast.includes(':')?fail(bad):check(get(address(ast)))
  if (!Array.isArray(ast)) {
   if (ast[0]==='"') return ast.slice(1,-1).replaceAll('""','"')
   const v=literal(ast.toUpperCase())
   return typeof v==='string'?fail(unknown):v
  }
  const [op,a,b]=ast
  if (op==='fn') return call(a,ast.slice(2),run,get)
  const left=run(a)
  if (ast.length===2) return op==='+'?left:op==='-'?-number(left):number(left)/100
  if (op==='&') return text(left)+text(run(b))
  if (rank[op]===1) {
   const n=compare(left,run(b))
   return op.includes(n===0?'=':n < 0?'<':'>')
  }
  const x=number(left), y=number(run(b))
  if (op==='/' && !y) fail(div)
  if (op==='^' && !x && y<=0) fail(y?div:numError)
  return finite(op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:op==='/'?x/y:x**y)
 }

 return names.map(ref => {
  const v=get(address(ref))
  return ref+'\t'+(err(v)?v.description:typeof v==='string'?JSON.stringify(v):typeof v==='number'?v:text(v))+'\n'
 }).join('')
}

if (import.meta.main) {
 const {MAKEFUN_INPUT_DIR:input='/input',MAKEFUN_OUTPUT_DIR:output='/output'}=process.env
 for (const id of fs.readdirSync(input)) {
  const dir=output+'/'+id
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(dir+'/values.txt',evaluate(fs.readFileSync(input+'/'+id+'/workbook.txt','utf8')))
 }
}
