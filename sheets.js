'use strict'
const Deliver=(()=>{
 const P=Plan,F=Flora,{svg,t,rect,line,fit,scene,fmt}=Drawing
 const titles={plan:'种植平面图',bubble:'同种泡泡图',flower:'花期表',list:'苗木表',months:'方案预期花月分析',colors:'方案色彩构成',height:'方案株高分布',layer:'空间层次分析'}
 const range=Array.from({length:12},(_,i)=>i+1)
 const stateText=b=>b.state+(b.event?'※':'')
 const legend='京 北京日期　参 英爱参考　· 未列　待 待补　类 类群不外推　裸 裸子　竹 竹类　无 孢子植物　※ 北京平均始花或单日见花，不代表整月　＋ 方案预期'
 function stats(d){
  const info=P.inspect(d),rows=[],map=new Map(),counts=d.spec.map(()=>[0,0])
  for(const {k,ok} of info.nodes){counts[k][0]++;if(!ok)counts[k][1]++}
  const specs=[]
  d.spec.forEach((s,k)=>{
   const [n,out]=counts[k];if(!n)return
   const p=P.plant(s),r={p,s,k,n,out}
   specs.push(r)
   if(!map.has(s.mid)){const a={p,n:0,out:0,codes:[]};rows.push(a);map.set(s.mid,a)}
   const a=map.get(s.mid);a.n+=n;a.out+=out;a.codes.push(P.num(k))
  })
  const months=range.map(m=>{
   const matches=specs.filter(r=>r.s.months?.includes(m))
   return [new Set(matches.map(r=>r.p.mid)).size,matches.reduce((v,r)=>v+r.n,0)]
  })
  return {rows,specs,months,info}
 }
 function table(d,key){
  const {rows,specs}=stats(d)
  if(key==='flower')return [['植物名称','统一编号','身份层级','总株数',...range.map(m=>m+'月'),'北京资料','异地参考','越界株数','方案月份（含旧稿）','图例'],...rows.map(({p,n,out})=>[p.cn,p.mid,p.level,n,...p.bloom.map(b=>stateText(b)+(specs.some(r=>r.p===p&&r.s.months?.includes(b.month))?'＋':'')),p.traits.bj||'—',p.traits.other||'—',out,specs.filter(r=>r.p===p&&r.s.months?.length).map(r=>'图号'+P.num(r.k)+' '+r.s.months.join('、')+'月').join('；')||'—',legend])]
  return [['图号','植物名称','科','属','拉丁名','株数','方案株高 cm','方案冠幅 cm','方案株距 cm','层次','方案色','规格来源','统一编号','身份层级','审核状态','越界株数','株高资料 cm','冠幅资料 cm','复核事项','地区 / 苗圃','规格年份'],...specs.map(({p,k,s,n,out})=>['图'+P.num(k),p.cn,p.family_cn||p.family||'待核',p.genus_cn||p.genus||'待核',p.latin,n,s.h,s.w,s.spacing,P.layer[s.layer],s.color,s.source,p.mid,p.level,p.gate,out,p.traits.height||'—',p.traits.width||'—',p.care.caution,s.region||'—',s.year||'—'])]
 }
 function plain(v){
  const text=String(v).replace(/[\n\t\r]+/g,' ')
  return typeof v!=='number'&&/^\s*[=+@-]/.test(text)?"'"+text:text
 }
 function text(rows,csv=false){
  return rows.map(r=>r.map(v=>csv?'"'+plain(v).replaceAll('"','""')+'"':plain(v)).join(csv?',':'\t')).join('\r\n')
 }
 function header(d,key,width,m){
  const total=d.points.length
  return t(54,50,'FLORASCAPE    /    花境设计     ·     1.6',17,'#638365','start',600)+t(54,102,titles[key]+'　'+d.title.slice(0,22),31,'#143e30','start',700)+
   t(width-55,52,fmt(d.length/100)+' × '+fmt(d.depth/100)+' m　·　有效面积 '+fmt(m.info.area)+' ㎡',18,'#345b48','end')+
   t(width-55,98,m.rows.length+' 项材料　 /　'+total+' 株　 /　越界 '+m.info.out.length+' 株',18,m.info.out.length?'#b4522f':'#345b48','end')+line(54,128,width-54,128)
 }
 function graphic(d,key,labels=true){
   const m=stats(d),w=1600,total=d.points.length
   let body='',bottom='',height=920
   if(key==='plan'||key==='bubble'){
    const cam=fit(d,1500,830,52),g=scene(d,1500,830,cam,{mode:key,labels,exported:true})
    body='<svg x="50" y="146" width="1500" height="830" overflow="hidden">'+g.content+'</svg>'
    body+=t(55,1012,key==='bubble'?'同材料按冠幅净距 ≤ '+d.gap+' cm 连通　·　'+g.groups+' 组　·　标注为规格图号 × 株数':'图号对应苗木表　·　尺寸以米计　·　左上角为原点',18,'#3b654f','start')
    m.specs.forEach(({p,s,k,n},j)=>{
     const x=54+j%4*375,y=1055+Math.floor(j/4)*48
     body+=rect(x,y-18,24,24,s.color,8)+t(x+36,y,P.num(k)+'  '+p.cn.slice(0,18)+' × '+n,16,'#193927','start')
    })
    height=1125+Math.ceil(m.specs.length/4)*48
    bottom='平面按方案冠幅绘制，泡泡轮廓用于表达组团。图例含全部实例，越界株请先纠正。'
   }else if(key==='months'){
    const max=Math.max(1,...m.months.map(a=>a[1])),mx=Math.max(1,...m.months.map(a=>a[0]))
    body+=t(56,180,'预期花月 · 方案株数（柱）',21,'#235a43','start',700)+t(w-56,180,'材料数（折线）',21,'#b0523e','end',700)
    const x=i=>162+i*116, y=v=>690-438*v/max
    for(let i=0;i<=4;i++){const v=Math.round(max*i/4);if(i&&v===Math.round(max*(i-1)/4))continue;body+=line(100,y(v),1500,y(v))+t(85,y(v)+6,v,17,'#63816d','end')}
    let linepoints=[]
    m.months.forEach(([n,k],i)=>{
     body+=rect(x(i)-31,y(k),62,690-y(k),'#619e7b',6)+t(x(i),735,(i+1)+'月',20)+t(x(i),777,k+' 株',18,'#24533b')+t(x(i),811,n+' 项',18,'#ac4b32')
     linepoints.push([x(i),690-n*462/mx])
    })
    body+='<polyline points="'+linepoints.join(' ')+'" stroke="#b95439" fill="none" stroke-width="4"/>'+linepoints.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="7" fill="#b95439"/>').join('')+t(1515,232,mx+' 项',16)
    const without=m.specs.filter(r=>!r.s.months?.length).length
    bottom='只计手填或旧稿月份，按规格累计株数，按材料去重。未设月份的规格 '+without+' 项。统计为材料覆盖，不代表实际开花量。'
   }else{
    const data=new Map(),palette=['#317756','#77a27a','#ad7a43','#5c789c','#b47587','#7f928b']
    const add=(k,n)=>data.set(k,(data.get(k)||0)+n)
    if(key==='height')for(const k of ['≤ 30 cm','31–60 cm','61–90 cm','91–120 cm','121–180 cm','> 180 cm'])add(k,0)
    if(key==='layer')Object.values(P.layer).forEach(k=>add(k,0))
    for(const {s,n} of m.specs){
     const k=key==='height'?[...data.keys()][[30,60,90,120,180,Infinity].findIndex(x=>s.h<=x)]:key==='colors'?s.color.toUpperCase():P.layer[s.layer]
     add(k,n)
    }
    const entries=[...data],rowH=entries.length>10?51:82
    height=Math.max(780,330+rowH*entries.length)
    body+=t(56,190,'按方案株数统计',22,'#285740','start',700)+t(1530,190,'株数　/　占比',18,'#285740','end')
    entries.forEach(([k,n],i)=>{
      const y=250+i*rowH,c=key==='colors'?k:palette[i%palette.length]
      body+=rect(58,y-20,28,28,'#b7c3b4',8)+rect(60,y-18,24,24,c,7)+t(110,y,k,21,'#315242','start')+rect(310,y-22,988,28,'#e3e9df',10)+rect(310,y-20,988*n/(total||1),24,c,8)+t(1532,y,n+' 株　'+(100*n/(total||1)).toFixed(1)+'%',20,'#315242','end')
    })
    bottom=key==='colors'?'每株只计一种方案色，不把参考花色拆成多株。色值为图面设定，不代表实物色卡。':'方案分组按全部实例计。高度与层次均为设计设定，未定层次单列。'
   }
   return svg(w,height,rect(0,0,w,height,'#fffef9')+header(d,key,w,m)+body+line(54,height-74,w-54,height-74)+t(55,height-33,bottom+'　待复核或待筛 '+m.rows.filter(a=>a.p.gate!=='常规核查').length+' 项。',17,'#56705e','start'))
 }
 function download(blob,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 async function png(xml,name){
  const img=new Image(),url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}))
  try{
    img.src=url;await img.decode()
    const c=document.createElement('canvas')
    const ratio=Math.min(1.5,14000/img.height)
    c.width=Math.round(img.width*ratio);c.height=Math.round(img.height*ratio)
    c.getContext('2d').drawImage(img,0,0,c.width,c.height)
    const b=await new Promise(r=>c.toBlob(r))
    if(!b)throw Error('图面过大，请改用 SVG')
    download(b,name+'.png')
  }finally{URL.revokeObjectURL(url)}
 }
 return {titles,legend,stats,table,text,graphic,png,download}
})()
