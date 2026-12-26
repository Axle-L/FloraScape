/* All model distances are centimetres. The sampled contour is also the SVG boundary. */
window.BedLayout=(()=>{
 const cross=([a,b],[c,d],[e,f])=>(c-a)*(f-b)-(d-b)*(e-a)
 const pairs=(p,fn)=>p.map((a,i)=>fn(a,p[(i+1)%p.length],i))
 const area=p=>Math.abs(pairs(p,([x,y],[a,b])=>x*b-y*a).reduce((a,b)=>a+b,0)/2)
 function contour(s){
   let p=s.outline
   if(s.smooth)for(let k=0;k<3;k++){
    p=pairs(p,([a,b],[c,d])=>[[(3*a+c)/4,(3*b+d)/4],[(a+3*c)/4,(b+3*d)/4]]).flat()
   }
   return p
 }
 function preset(name,L,D){
   const presets={
    rect:[[0,0],[100,0],[100,100],[0,100]],
    wave:[[0,17],[12,0],[28,1],[47,22],[61,15],[79,0],[97,12],[100,52],[94,85],[73,99],[58,83],[44,79],[22,100],[6,89],[0,62]],
    island:[[0,36],[14,7],[41,0],[65,22],[87,8],[100,39],[96,76],[75,100],[50,91],[31,69],[9,83]],
    angle:[[0,0],[100,0],[100,55],[60,55],[60,100],[0,100]]
   }
   return presets[name].map(([x,y])=>[Math.round(x*L/100),Math.round(y*D/100)])
 }
 function simple(p){
   const n=p.length
   for(let i=0;i<n;i++){
    const a=p[i],b=p[(i+1)%n],prev=p[(i+n-1)%n]
    if(a[0]===b[0]&&a[1]===b[1])return false
    if(!cross(prev,a,b)&&(prev[0]-a[0])*(b[0]-a[0])+(prev[1]-a[1])*(b[1]-a[1])>0)return false
    for(let j=i+2;j<n;j++){
     if(i===0&&j===n-1)continue
     const c=p[j],d=p[(j+1)%n]
     if([0,1].some(k=>Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.min(a[k],b[k])>Math.max(c[k],d[k])))continue
     if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return false
    }
   }
   return true
 }
 function valid(s){
   const p=s.outline
   if(!Array.isArray(p)||p.length<3||p.length>24||typeof s.smooth!=='boolean')return false
   if(!p.every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)&&a[0]>=0&&a[1]>=0&&a[0]<=s.length&&a[1]<=s.depth))return false
   if(!simple(p))return false
   const c=contour(s)
   return area(c)>=100&&(!s.smooth||simple(c))
 }
 function clearance(p,x,y){
   let inside=false,min=Infinity
   for(let i=0,j=p.length-1;i<p.length;j=i++){
     const a=p[j],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],xx=x-a[0],yy=y-a[1]
     if((a[1]>y)!==(b[1]>y)&&xx<dx*yy/dy)inside=!inside
     const t=Math.max(0,Math.min(1,(xx*dx+yy*dy)/(dx*dx+dy*dy)))
     min=Math.min(min,(xx-dx*t)**2+(yy-dy*t)**2)
   }
   return (inside?1:-1)*Math.sqrt(min)
 }
 function stats(s){
   const p=contour(s),counts={},edge=new Set(),bad=new Set()
   let pairs=0
   s.points.forEach(([id,x,y],i)=>{
     counts[id]=(counts[id]||0)+1
     const r=s.values[id].w/2
     if(clearance(p,x,y)+1e-7<r)edge.add(i)
     for(let j=0;j<i;j++){
       const [k,a,b]=s.points[j]
       if((x-a)**2+(y-b)**2<(r+s.values[k].w/2)**2){bad.add(i);bad.add(j);pairs++}
     }
   })
   return {counts,edge,bad,pairs,area:area(p)/10000,groups:new Set(s.groups.filter(Boolean)).size}
 }
 function random(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 }
 function engine(s,seed,gap){
   const rnd=random(seed),p=contour(s)
   const can=(id,x,y)=>{
     const r=s.values[id].w/2
     if(x<r||y<r||x>s.length-r||y>s.depth-r)return false
     if(s.points.some(([k,a,b])=>(a-x)**2+(b-y)**2<((r+s.values[k].w/2)*gap)**2))return false
     return clearance(p,x,y)>=r-1e-7
   }
   function start(id,target){
     let best=null,score=-Infinity
     for(let i=0;i<430;i++){
       const x=Math.round(s.length*rnd()),y=Math.round(s.depth*rnd())
       if(!can(id,x,y))continue
       const flank=clearance(p,x,y)/s.values[id].w
       const value=rnd()*.18+Math.min(1.3,flank)*.11-Math.abs(y/s.depth-target)
       if(value>score){score=value;best=[x,y]}
     }
     return best
   }
   function group(id,n,at){
     if(!at||!can(id,...at)||s.points.length>=100)return 0
     let tag=1
     while(s.groups.includes(tag))tag++
     const base=s.values[id].w*gap
     const first=s.points.length
     const put=(x,y)=>{s.points.push([id,x,y]);s.groups.push(tag)}
     put(...at)
     for(let i=1;i<n&&s.points.length<100;i++){
       let best=null,score=Infinity
       for(let k=0;k<90;k++){
         const [,u,v]=s.points[first+Math.floor(i*rnd())]
         const a=rnd()*Math.PI*2,r=base*(1.008+.16*rnd())
         const x=Math.round(u+r*Math.cos(a)),y=Math.round(v+r*Math.sin(a))
         if(!can(id,x,y))continue
         const d=Math.hypot(x-at[0],(y-at[1])*1.6)/base+rnd()*.48
         if(d<score){best=[x,y];score=d}
       }
       if(!best)break
       put(...best)
     }
     if(s.points.length===first+1)s.groups[first]=0
     return s.points.length-first
   }
   return {start,group,can}
 }
 // A seeded, height-biased arrangement. Preserve complete candidate list when a species won't fit.
 function arrange(input,{seed=1,gap=1,size=5}={}){
   const s={...input,points:[],groups:[]},e=engine(s,seed,gap)
   const list=s.palette.slice().sort((a,b)=>s.values[b].h-s.values[a].h)
   const hi=Math.max(...list.map(i=>s.values[i].h)),lo=Math.min(...list.map(i=>s.values[i].h))
   for(let round=0;round<100&&s.points.length<100;round++){
     let c=s.points.length
     for(const id of list){
       if(s.points.length>=100)break
       const v=s.values[id],t=v.layer==='back'?.23:v.layer==='front'?.8:v.layer==='mid'?.52:
          ({frame:.24,main:.46,weave:.62,cover:.81}[v.role]??(hi===lo?.5:.23+.54*(hi-v.h)/(hi-lo)))
       const before=s.points.length
       const count=e.group(id,size,e.start(id,t))
       if(count===1&&size>1&&round>0){s.points.length=before;s.groups.length=before}
     }
     if(c===s.points.length)break
   }
   return s
 }
 return {area,contour,preset,valid,clearance,stats,engine,arrange}
})()
