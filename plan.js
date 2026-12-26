'use strict'
const Plan=(()=>{
 const B=BedLayout,F=Flora,MAX=2000,SCHEMA='FloraScape.border.v1'
 const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
 const plant=v=>F.byId.get(v.mid), num=n=>String(n+1).padStart(2,'0')
 const layer={auto:'待分层',front:'前景',mid:'中景',back:'后景'}
 const range=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 function blank(length=1000,depth=1000){
  return {schema:SCHEMA,title:'未命名花境',length,depth,outline:B.preset('rect',length,depth),smooth:false,holes:[],spec:[],points:[],gap:18}
 }
 function example(){
  const d=blank(800,370)
  d.title='夏日花径'
  d.outline=[[0,120],[50,28],[206,6],[360,56],[485,95],[617,6],[768,37],[800,194],[765,324],[670,363],[495,304],[363,330],[217,367],[34,314]]
  d.smooth=true
  d.spec=[
   ['0143',83,60,'#cd6181','back'],['0186',52,47,'#7868b2','mid'],['0154',66,51,'#fffdf3','mid'],
   ['0207',28,40,'#799da0','front'],['0174',15,50,'#dc8aa8','front'],['0175',45,45,'#6486c5','mid'],['0149',56,55,'#b94963','back']
  ].map(([code,h,w,color,layer])=>({mid:{"0143":"FM-R0084","0207":"FM-R0097","0149":"FM-R0125","0154":"FM-R0147","0174":"FM-R0209","0175":"FM-R0217","0186":"FM-R0260"}[code],h,w,color,layer,source:'示例方案',months:({'0143':[7,8],'0186':[6,7],'0154':[6],'0207':[],'0174':[5],'0175':[7,8],'0149':[9]})[code],spacing:Math.round(w*.94)}))
  const zones=[[110,88,0],[236,82,6],[380,137,2],[514,140,0],[691,90,6],[63,223,2],[178,179,1],[315,176,5],[419,226,1],[605,172,5],[715,204,2],[129,288,3],[260,278,4],[360,292,3],[542,268,4],[685,298,3]]
  const outline=B.contour(d)
  let seed=61
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let j=0;j<7;j++)for(const [cx,cy,k] of zones){
   const angle=(j-1)*Math.PI/3+cx*.03,r=j?d.spec[k].spacing:0
   const x=Math.round(cx+Math.cos(angle)*r+rnd()*6),y=Math.round(cy+Math.sin(angle)*r+rnd()*6)
   if(B.clearance(outline,x,y)>d.spec[k].w*.42&&!d.points.some(([l,u,v])=>Math.hypot(x-u,y-v)<.418*(d.spec[k].w+d.spec[l].w)))d.points.push([k,x,y])
  }
  return d
 }
 const box=([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]
 function cross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
 function cuts(poly,a,b){
   return poly.some((d,i)=>{
    const c=poly[(i+1)%poly.length]
    return [0,1].every(k=>Math.max(a[k],b[k])>=Math.min(c[k],d[k])&&Math.max(c[k],d[k])>=Math.min(a[k],b[k]))&&cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0
   })
 }
 function validate(d){
  check(d?.schema===SCHEMA&&typeof d.title==='string'&&d.title.trim().length&&d.title.length<=48&&!/[\x00-\x1f]/.test(d.title),'不是有效的新版方案或名称无效')
  check(range(d.length,50,10000)&&range(d.depth,50,10000)&&range(d.gap,0,100),'场地每边限 0.5–100 m，连接净距限 0–100 cm')
  check(B.valid(d),'边界无效，请检查自交、重复节点或越界')
  check(Array.isArray(d.holes)&&d.holes.length<=20,'最多 20 块避让区')
  const edge=B.contour(d)
  d.holes.forEach((r,i)=>{
    check(Array.isArray(r)&&r.length===4&&r.every(n=>range(n,1,10000)),'避让区坐标或尺寸无效')
    const [x,y,w,h]=r,poly=box(r)
    check(poly.every(([u,v],j)=>B.clearance(edge,u,v)>0&&!cuts(edge,poly[j],poly[(j+1)%4])),'避让区须完整位于花境内部')
    check(d.holes.slice(0,i).every(([a,b,c,e])=>x+w<a||x>a+c||y+h<b||y>b+e),'避让区不能相交或相接')
  })
  check(Array.isArray(d.spec)&&d.spec.length<=600,'规格数上限为 600')
  d.spec.forEach(s=>{
   const p=plant(s)
   check(p&&typeof s.color==='string'&&typeof s.layer==='string'&&range(s.h,1,6000)&&range(s.w,5,3000)&&range(s.spacing,5,3000)&&/^#[0-9a-f]{6}$/i.test(s.color)&&Object.hasOwn(layer,s.layer)&&['示例方案','手动设定','旧版方案'].includes(s.source),'规格或编号无效，请核对材料与尺寸')
   check(s.region===undefined||typeof s.region==='string'&&s.region.length<=36&&!/[\x00-\x1f\ufffe\uffff]|^\s*[=+@-]/.test(s.region),'请填写有效的地区或苗圃名称')
   check(s.year===undefined||range(s.year,1000,9999),'规格年份须为四位数')
   check(s.months===undefined||Array.isArray(s.months)&&new Set(s.months).size===s.months.length&&s.months.length<=12&&s.months.every(m=>range(m,1,12)),'方案月份无效')
  })
  check(Array.isArray(d.points)&&d.points.length<=MAX,'每份方案最多 '+MAX+' 株')
  for(const r of d.points)check(Array.isArray(r)&&(r.length===3||r.length===4)&&range(r[0],0,d.spec.length-1)&&r.slice(1,3).every(x=>range(x,0,10000))&&(r.length===3||range(r[3],0,999999)),'实例坐标、组号或材料引用无效')
  return d
 }
 function inspect(d){
  const poly=B.contour(d),holes=d.holes.map(box)
  const within=(x,y)=>B.clearance(poly,x,y)>=0&&!holes.some(r=>B.clearance(r,x,y)>=0)
  const nodes=d.points.map(([k,x,y],id)=>({k,x,y,id,r:d.spec[k].w/2,mid:d.spec[k].mid,ok:within(x,y)}))
  return {poly,holes,within,nodes,out:nodes.filter(o=>!o.ok),area:(B.area(poly)-d.holes.reduce((n,[,,w,h])=>n+w*h,0))/10000}
 }
 async function load(text){
  let d
  try{d=JSON.parse(text)}catch{throw Error('无法读取 JSON')}
  if(d?.schema===SCHEMA)return validate(d)
  const t=await Migration.inspect(text,'',true)
  check(t.kind==='plan'&&t.parsed,'请选择花境草图文件')
  const b=t.parsed,plan=blank(b.length,b.depth)
  Object.assign(plan,{title:b.title,outline:b.outline,smooth:b.smooth,legacy:{schema:t.schema,month:b.month,light:b.light,study:b.study,values:b.values}})
  plan.spec=b.palette.map(id=>{
   const v=b.values[id]
   return {...v,mid:F.resolve(id).mid,spacing:v.w,source:'旧版方案'}
  })
  plan.points=b.points.map(([id,x,y],i)=>[b.palette.indexOf(id),x,y,b.groups[i]])
  return validate(plan)
 }
 // Kruskal-style components: only visible links, with one bridge per merge.
 function groups(d,info=inspect(d)){
  const a=info.nodes.filter(n=>n.ok).sort((p,q)=>p.x-q.x),parent=d.points.map((_,i)=>i)
  const root=i=>{while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i}
  const cap=Math.max(0,...a.map(n=>n.r)),links=[]
  for(let i=0;i<a.length;i++){
   const p=a[i]
   for(let j=i+1;j<a.length;j++){
    const q=a[j];if(q.x-p.x>p.r+cap+d.gap)break
    if(p.mid!==q.mid||root(p.id)===root(q.id)||Math.hypot(p.x-q.x,p.y-q.y)>p.r+q.r+d.gap)continue
    const u=[p.x,p.y],v=[q.x,q.y]
    if(cuts(info.poly,u,v)||info.holes.some(h=>cuts(h,u,v)))continue
    parent[root(q.id)]=root(p.id);links.push([p,q])
   }
  }
  const out=new Map()
  for(const p of a){const k=root(p.id);if(!out.has(k))out.set(k,{nodes:[],links:[]});out.get(k).nodes.push(p)}
  for(const l of links)out.get(root(l[0].id)).links.push(l)
  return [...out.values()]
 }
 // Local binary union, trace all outer rings and holes. Two passes of corner cutting.
 function bubble(g){
  const a=g.nodes
  if(a.length===1){const {x,y,r}=a[0];return 'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0Z'}
  const x0=Math.min(...a.map(o=>o.x-o.r)),x1=Math.max(...a.map(o=>o.x+o.r)),y0=Math.min(...a.map(o=>o.y-o.r)),y1=Math.max(...a.map(o=>o.y+o.r))
  const step=Math.max(.25,Math.min(...a.map(o=>o.r))/14,(x1-x0)/1150,(y1-y0)/1150)
  const W=Math.ceil((x1-x0)/step)+7,H=Math.ceil((y1-y0)/step)+7,mask=new Uint8Array(W*H)
  function disk(x,y,r){
   const X=(x-x0)/step+3,Y=(y-y0)/step+3,R=Math.max(.8,r/step)
   for(let j=Math.ceil(Y-R);j<=Y+R;j++){
    const t=Math.sqrt(Math.max(0,R*R-(j-Y)**2))
    mask.fill(1,j*W+Math.ceil(X-t),j*W+Math.floor(X+t)+1)
   }
  }
  a.forEach(o=>disk(o.x,o.y,o.r))
  for(const [p,q] of g.links){
   const r=Math.min(p.r,q.r)*.64,dist=Math.hypot(q.x-p.x,q.y-p.y)
   const n=Math.ceil(dist/Math.max(r*.46,step))
   for(let i=1;i<n;i++)disk(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n,r)
  }
  const edges=new Map()
  function add(x,y){if(!edges.has(x))edges.set(x,[]);edges.get(x).push(y)}
  for(let k=W;k<mask.length-W;k++)if(mask[k]){
   if(!mask[k-W])add(k,k+1)
   if(!mask[k+1])add(k+1,k+1+W)
   if(!mask[k+W])add(k+1+W,k+W)
   if(!mask[k-1])add(k+W,k)
  }
  const xy=([x,y])=>[+(x0+(x-3.5)*step).toFixed(2),+(y0+(y-3.5)*step).toFixed(2)].join(' ')
  let path=''
  while(edges.size){
   const start=edges.keys().next().value
   let k=start,ring=[]
   do{
    ring.push([k%W,Math.floor(k/W)])
    const next=edges.get(k),n=next.pop();if(!next.length)edges.delete(k);k=n
   }while(k!==start)
   const signed=ring.reduce((v,[x,y],i)=>{const [u,w]=ring[(i+1)%ring.length];return v+x*w-u*y},0)/2
   if(signed<0&&-signed*step*step<Math.min(...a.map(o=>o.r))**2*.8)continue
   if(ring.length>14)ring=ring.filter((_,i)=>i%3===0)
   for(let pass=0;pass<2;pass++)ring=ring.map((v,i)=>v.map((x,j)=>(ring[(i+ring.length-1)%ring.length][j]+x*2+ring[(i+1)%ring.length][j])/4))
   const mid=i=>xy(ring[i].map((x,j)=>(x+ring[(i+1)%ring.length][j])/2))
   path+='M'+mid(ring.length-1)+ring.map((v,i)=>'Q'+xy(v)+' '+mid(i)).join('')+'Z'
  }
  return path
 }
 function applySpec(d,k,s,one=-1){
  const prior=d.spec[k]
  check(k===d.spec.length||prior?.mid===s.mid,'材料编号不符')
  if(one>=0)check(d.points[one]?.[0]===k,'所选植株已变更')
  const same=a=>['mid','w','h','spacing','color','layer','region','year'].every(key=>a[key]===s[key])&&
    [...(a.months||[])].sort().join() === [...(s.months||[])].sort().join()
  if(prior&&same(prior))return k
  const match=d.spec.findIndex(same)
  if(one>=0){
   if(match>=0){d.points[one][0]=match;return match}
   if(d.points.some((pt,i)=>i!==one&&pt[0]===k)){
    k=d.spec.length;d.points[one][0]=k
   }
  }else if(match>=0)throw Error('与图 '+num(match)+' 规格一致，请直接使用已有图号')
  d.spec[k]=s
  return k
 }
 return {applySpec,MAX,SCHEMA,esc,num,plant,layer,blank,example,box,validate,inspect,load,groups,bubble}
})()
