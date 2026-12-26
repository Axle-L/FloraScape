'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const ctx=vm.createContext({window:{},structuredClone})
for(const f of ['data','core','layout','migration','plan','drawing','sheets']){
 const s=fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8')
 vm.runInContext(s,ctx)
 if(f==='layout')ctx.BedLayout=ctx.window.BedLayout
}
const {Flora:F,Plan:P,Deliver:D}=vm.runInContext('({Flora,Plan,Deliver})',ctx)
const d=P.validate(P.example()),a=P.blank()
assert.equal(P.inspect(a).area,100)
assert.equal(P.groups(d).length,16)
assert.equal(F.search('松果菊').items[0].latin,'Echinacea purpurea')
let valid=0
for(const p of F.plants){
 const s={...d.spec[0],mid:p.mid,months:[]}
 const doc={...a,spec:[s],points:[[0,124,124]]}
 valid++
 assert.equal(D.table(P.validate(doc),'list')[1][4],p.latin)
 const r=D.table(doc,'flower')[1]
 for(let i=0;i<12;i++)assert.equal(r[4+i],p.bloom[i].state+(p.bloom[i].event?'※':''))
}
assert.equal(valid,310)
assert.throws(()=>P.validate({...d,spec:[{...d.spec[0],mid:'invalid'}],points:[]}))
const v=structuredClone(d), spec={...v.spec[0],h:108,w:58,year:2027,region:'北京海淀'}
assert.equal(P.applySpec(v,0,spec,0),7)
P.validate(v)
assert.equal(v.spec[0].h,d.spec[0].h)
assert.equal(v.points[0][0],7)
assert.equal(D.table(v,'list').at(-1).slice(-2).join(','),'北京海淀,2027')
assert.throws(()=>P.validate({...v,spec:[{...spec,region:'=1'}],points:[]}))
assert.throws(()=>P.validate({...v,spec:[{...spec,year:0}],points:[]}))
for(const m of [0,13,NaN])assert.throws(()=>P.validate({...d,spec:[{...d.spec[0],months:[m]}],points:[]}))
const t={...a,spec:[d.spec[0],{...d.spec[0],w:30,months:[7]}],points:[[0,200,200],[1,235,200]]}
assert.equal(D.stats(t).months[6].join(','),'1,2')
assert.equal(D.table(t,'flower').length,2)
assert.equal(D.table(t,'list').length,3)
assert.equal(D.table(t,'flower')[1][10].slice(-1),'＋')
assert.equal(P.groups(t).length,1)
for(const k of ['plan','bubble','months','colors','height','layer'])assert.doesNotMatch(D.graphic(d,k),/NaN|undefined|Infinity|<script/)
console.log('PASS model, specs, charts, month evidence and design assumptions')
