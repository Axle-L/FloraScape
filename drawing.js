'use strict'
const Drawing=(()=>{
 const P=Plan,h=P.esc
 const fmt=n=>Number(n.toFixed(2))
 const t=(x,y,text,size=14,color='#425f52',anchor='middle',weight=400)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+h(text)+'</text>'
 const line=(x,y,a,b,color='#d6dfd4',width=1)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="'+color+'" stroke-width="'+width+'"/>'
 const rect=(x,y,w,h,fill,rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>'
 const svg=(w,h,content)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" font-family="Microsoft YaHei, sans-serif">'+content+'</svg>'
 function fit(d,w,h,pad=35){
  const z=Math.min((w-2*pad)/d.length,(h-2*pad)/d.depth)
  return {z,x:(w-d.length*z)/2,y:(h-d.depth*z)/2}
 }
 function nice(units){
  const p=10**Math.floor(Math.log10(units))
  return [1,2,5,10].map(k=>k*p).find(n=>n>=units)||10*p
 }
 const outline=a=>'M'+a.map(([x,y])=>fmt(x)+','+fmt(y)).join('L')+'Z'
 function symbol(i,s,exported){
  // 工作图以色面和叶脉区分图号。成图仍沿用原矢量花叶。
  if(!exported){
   const leaf=P.plant(s).group==='观赏草'?'M-28 22Q-9 -25 -8 -40M-5 33Q3 -20 24 -32M12 32Q24 0 37 -8':
    'M0 0Q-33 -5 -30 -27Q-7 -30 0 0Q9 -34 33 -21Q29 4 0 0Q24 23 1 40Q-20 23 0 0Z'
   return '<g id="work'+i+'"><circle r="49" fill="'+s.color+'" fill-opacity=".73" stroke="#57745d" stroke-width="2"/><path d="'+leaf+'" stroke="#365d48" stroke-opacity=".45" stroke-linecap="round" stroke-width="3" fill="none"/></g>'
  }
  const c=s.color,grass=P.plant(s).group==='观赏草',leaves=['#386753','#54784c','#78925c','#456e5e','#91a661']
  let art='<circle r="49" fill="'+(grass?'#e3ece6':'#e3ead7')+'" stroke="#849e84" stroke-width=".85"/>'
  for(let j=0;j<(grass?32:19);j++){
    const a=j*137.51,u=36+Math.sin(j*32+i)*10,b=grass?2:6+Math.sin(j)*2
    art+='<path transform="rotate('+a+')" d="M0 0Q-'+b+' -23 0 -'+u+'Q'+(b*1.65)+' -16 0 0" fill="'+(grass?(j%2?'#698f84':'#457367'):leaves[(j+i)%5])+'"/>'
  }
  if(!grass)for(let j=0;j<8;j++){
    const size=7+2*Math.cos(j*3+i)
    art+='<g transform="rotate('+(j*45+i*5)+') translate(0 -'+(25+Math.sin(j*2.2)*9)+')" fill="'+c+'">'+Array.from({length:6},(_,k)=>'<ellipse cy="-'+size*.6+'" rx="'+size*.42+'" ry="'+size*.7+'" transform="rotate('+k*60+')" stroke="#655730" stroke-opacity=".2" stroke-width=".65"/>').join('')+'<circle r="3.6" fill="#dfac45" stroke="#72582c" stroke-width="1"/></g>'
  }
  return '<g id="sp'+i+'">'+art+'</g>'
 }
 function guides(d,W,H,{x,y,z},grid){
  const step=nice(52/z),g=step*z,X=d.length*z,Y=d.depth*z
  let gridLines='',axis=''
  for(let i=Math.max(0,Math.ceil(-x/g));i*step<=d.length&&i*g+x<=W;i++){
   const u=x+i*g
   if(grid)gridLines+=line(u,y,u,y+Y,'#879982',.65)
   if(u>=36&&u<W-14)axis+=t(u,18,fmt(i*step/100),11)
  }
  for(let i=Math.max(0,Math.ceil(-y/g));i*step<=d.depth&&i*g+y<=H;i++){
   const v=y+i*g
   if(grid)gridLines+=line(x,v,x+X,v,'#879982',.65)
   if(v>28&&v<H-10)axis+=t(28,v+4,fmt(i*step/100),11,'#46705c','end')
  }
  const L=nice(50/z)
  let footer=rect(12,H-38,L*z+22,29,'#ffffffea',6)+line(22,H-16,22+L*z,H-16,'#284e3d',2)+t(22+L*z/2,H-21,fmt(L/100)+' m',11)
  return {gridLines,scale:rect(0,0,W,24,'#fcfcf8eb')+rect(0,0,34,H,'#fcfcf8eb')+axis+t(15,18,'m',12)+footer}
 }
 function scene(d,W,H,cam,options={}){
  const {x,y,z}=cam,{mode='plan',labels=true,selected=-1,tool='',grid=true,exported=false}=options
  const info=P.inspect(d),edge=outline(info.poly),full=edge+info.holes.map(outline).join('')
  const {gridLines,scale}=guides(d,W,H,cam,grid)
  let shapes='',signs='',handles=''
  const groups=mode==='bubble'?P.groups(d,info):[]
  if(mode==='bubble')for(const group of groups){
    const set=group.nodes,v=d.spec[set[0].k],c=v.color
    shapes+='<path d="'+P.bubble(group)+'" fill-rule="evenodd" fill="'+c+'" fill-opacity=".68" stroke="#3e5a48" stroke-width="'+1.35/z+'" stroke-linejoin="round"/>'
    const cx=set.reduce((n,p)=>n+p.x,0)/set.length,cy=set.reduce((n,p)=>n+p.y,0)/set.length
    const mid=set.reduce((a,b)=>Math.hypot(a.x-cx,a.y-cy)<Math.hypot(b.x-cx,b.y-cy)?a:b)
    const codes=Array.from(new Set(set.map(o=>o.k))).map(P.num)
    if(labels){
     const title=codes.join('/')+' × '+set.length
     const width=title.length*6.8+12
     signs+='<g transform="translate('+mid.x+' '+mid.y+') scale('+1/z+')">'+rect(-width/2,-11,width,22,'#fffffff2',9)+t(0,4,title,12,'#244d3b','middle',600)+'</g>'
    }
  }
  const used=new Set()
  for(const o of info.nodes){
   const {x:u,y:v,r,k,id,ok}=o,s=d.spec[k]
   if(ok&&mode==='plan'){
    used.add(k)
    shapes+='<use href="#'+(exported?'sp':'work')+k+'" transform="translate('+u+' '+v+') rotate('+(id*137%360)+') scale('+r/50+')"/>'
    if(labels&&r*z>=7)shapes+='<g transform="translate('+u+' '+v+') scale('+Math.min(1,r*z/14)/z+')"><circle r="10.5" fill="#fffef8" stroke="#81947e" stroke-width=".7"/>'+t(0,3.9,P.num(k),k<99?11:9,'#244937','middle',600)+'</g>'
   }
   if(!ok||id===selected)signs+='<circle cx="'+u+'" cy="'+v+'" r="'+(r+3/z)+'" stroke="'+(ok?'#143f32':'#bc4e24')+'" fill="'+(ok?'none':'#d64e2622')+'" stroke-width="'+2.5/z+'" stroke-dasharray="'+(ok?0:5/z)+'"/>'+(ok?'':t(u,v+4/z,'!'+(id+1),13/z,'#b04323'))
  }
  if(tool==='border'){
   handles+='<path d="'+outline(d.outline)+'" stroke="#778573" stroke-width="'+1/z+'" fill="none" stroke-dasharray="'+5/z+'"/>'
   d.outline.forEach(([u,v],i)=>{
    const [a,b]=d.outline[(i+1)%d.outline.length]
    handles+='<circle data-node="'+i+'" cx="'+u+'" cy="'+v+'" r="'+8/z+'" fill="#fff" stroke="#16563c" stroke-width="'+3/z+'"/><circle data-insert="'+i+'" cx="'+(u+a)/2+'" cy="'+(v+b)/2+'" r="'+6/z+'" fill="#59ae7b" stroke="#fff" stroke-width="'+1/z+'"/>'
   })
  }
  let footer=scale
  if(exported&&info.out.length)footer+=t(W-20,H-14,'有 '+info.out.length+' 株越界，见清单',14,'#a24729','end')
  const defs='<defs><pattern id="hatch" width="'+9/z+'" height="'+9/z+'" patternUnits="userSpaceOnUse"><path d="M0 '+9/z+'L'+9/z+' 0" stroke="#97a492" stroke-width="'+.55/z+'"/></pattern><clipPath id="gardenborder"><path clip-rule="evenodd" d="'+full+'"/></clipPath>'+[...used].map(k=>symbol(k,d.spec[k],exported)).join('')+'</defs>'
  const world='<g data-world="" transform="translate('+x+' '+y+') scale('+z+')">'
  return {groups:groups.length,content:defs+rect(0,0,W,H,'#fcfcf8')+
    world+rect(0,0,d.length,d.depth,'#eff1e8')+rect(0,0,d.length,d.depth,'url(#hatch)')+'<path d="'+full+'" fill="#e8eedc" fill-rule="evenodd"/></g>'+
    '<g data-grid="" opacity=".35" stroke-dasharray="4 4">'+gridLines+'</g>'+
    world+'<g clip-path="url(#gardenborder)">'+shapes+'</g><path d="'+full+'" stroke="#486850" stroke-width="'+2/z+'" fill="none"/>'+signs+handles+'</g>'+
    '<g data-scale="">'+footer+'</g>'}
 }
 return {scene,guides,fit,svg,t,rect,line,fmt}
})()
