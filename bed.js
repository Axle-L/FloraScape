'use strict'
const Bed=(()=>{
 const P=Plan,B=BedLayout,F=Flora,G=Drawing,D=Deliver,h=P.esc,fmt=G.fmt
 const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),board=$('#board'),modal=$('#modal')
 const paths={
 pen:'m5 15 12-12 4 4-12 12-6 2zM15 5l4 4',plus:'M4 12h16M12 4v16',folder:'M3 19V5h7l3 3h8v11zM3 12h18',down:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 share:'M4 15v5h16v-5M12 15V3M6 9l6-6 6 6',size:'M2 14 14 2l8 8L10 22zM6 10l3 3M10 6l3 3M14 2l3 3',border:'M6 4h12m2 2v12m-2 2H6M4 18V6M2 2h4v4H2zM18 2h4v4h-4zM2 18h4v4H2zM18 18h4v4h-4z',
 cursor:'M5 3l15 10-7 1-3 7z',pan:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
 undo:'M4 4v7h7M4 11q6-8 13-3 5 4 1 12',redo:'M20 4v7h-7M20 11q-6-8-13-3-5 4-1 12',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 tag:'M3 3h9l10 10-9 9L3 12zM8 8h.5',grid:'M3 3h18v18H3zM3 12h18M12 3v18',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',calendar:'M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m3 0h.1',
 list:'M3 5h2M9 5h12M3 12h2M9 12h12M3 19h2M9 19h12',chart:'M3 21h18M6 17V9m6 8V3m6 14v-5'
 }
 function icon(k){return '<svg aria-hidden="true" class="i" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'}
 all('[data-icon]').forEach(b=>{b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));if(b.title)b.setAttribute('aria-label',b.title)})
 const key='florascape-rc1-border-v1',clone=structuredClone
 let d=P.example(),cam,selected=-1,active=0,mode='plan',tool='select',labels=true,grid=true,drag,space=false,node=-1,batch=1
 let history=[],future=[],timer,locked=false,baseline=null
 function notify(msg){
   const el=$('#notice');(modal.open?modal:document.body).append(el);el.textContent=msg
   clearTimeout(timer);timer=setTimeout(()=>el.textContent='',3500)
 }
 let resumeList=null
 function close(){
   if(resumeList){
     const {top,left,k}=resumeList;resumeList=null
     output('list')
     const sc=$('#modal .scroll')
     sc.scrollTop=top;sc.scrollLeft=left
     sc.querySelector('[data-edit="'+k+'"]')?.focus({preventScroll:true})
     return
   }
   dismiss()
 }
 function dismiss(){document.body.append($('#notice'));modal.close();modal.onsubmit=null}
 modal.oncancel=e=>{e.preventDefault();close()}
 function popup(title,body,large=false){
   modal.onsubmit=null; // 切换对话框时不沿用上一张表单。
   document.body.append($('#notice'));modal.className=large?'large':''
   modal.innerHTML='<div class="pophead"><h2 id="heading">'+h(title)+'</h2><button data-act="close" aria-label="关闭">×</button></div>'+body
   modal.setAttribute('aria-labelledby','heading')
   if(!modal.open)modal.showModal()
   modal.scrollTop=0
 }
 function form(title,content,fn,ok='应用'){
  popup(title,'<form><div class="pad">'+content+'</div><div class="bottom"><button type="button" data-act="close">取消</button><button class="solid" type="submit">'+ok+'</button></div></form>')
  modal.onsubmit=e=>{e.preventDefault();try{fn(Object.fromEntries(new FormData(e.target)));close()}catch(e){notify(e.message)}}
 }
 const input=(k,t,v,min=1,max=10000,step=1)=>'<label>'+t+'<input required type="number" name="'+k+'" value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
 const select=(k,t,v,map)=>'<label>'+t+'<select name="'+k+'">'+Object.entries(map).map(([i,label])=>'<option value="'+i+'" '+(v==i?'selected':'')+'>'+h(label)+'</option>').join('')+'</select></label>'
 const button=(k,t,cls='')=>'<button type="button" class="'+cls+'" data-act="'+k+'">'+t+'</button>'
 function persist(){
  try{
   if(locked)throw Error()
   if(localStorage.getItem(key)!==baseline){$('#save').textContent='另页已更新 · 请另存 JSON';notify('本机已有其他修改，本页未覆盖。请先保存方案 JSON。');return}
   const str=JSON.stringify(d);localStorage.setItem(key,str);baseline=str
   if(localStorage.getItem(key)!==str)throw Error()
   $('#save').textContent='已存本机'
  }catch{$('#save').textContent='仅本次 · 请保存 JSON'}
 }
 function commit(next,refit=false){
  P.validate(next)
  history.push(d);if(history.length>45)history.shift()
  future=[];d=next;if(refit){cam=null;selected=node=-1;tool='select'}
  persist();render()
 }
 function change(fn,reset=false){const next=clone(d);fn(next);commit(next,reset)}
 function undo(back){
  const a=back?history:future,b=back?future:history
  if(!a.length)return
  b.push(d);d=a.pop();cam=null;selected=node=-1;tool='select';persist();render()
 }
 function item(s,k,n){
  const p=P.plant(s),image=F.live(p)[0],spec=k!==null
  const caption=spec?'高 '+s.h+' · 冠 '+s.w+' cm':null
  const desc=spec?[caption,P.layer[s.layer],s.region,s.year].filter(Boolean).join(' · '):''
  const body='<button type="button" class="entry" '+(spec?'data-spec="'+k+'" aria-pressed="'+(k===active)+'"':'data-mid="'+p.mid+'"')+'>'+
   (spec?'<span class="chip" style="--sw:'+s.color+'">'+P.num(k)+'</span>':'')+
   (image?'<img loading="lazy" src="'+image.src+'" alt="'+h(image.scope)+'" title="'+h(image.scope+' · '+image.credit+' · '+image.license)+'">':'<span class="missing"></span>')+
   '<span class="desc" title="'+h(desc)+'"><strong>'+h(p.cn)+'</strong><small>'+h(spec?caption:[p.latin,p.level,p.gate].filter(Boolean).join(' · '))+'</small></span><em>'+(spec?n+' 株':'查看 →')+'</em></button>'
  return spec?'<div class="specrow">'+body+'<button class="editSpec" data-edit="'+k+'" title="编辑规格" aria-label="编辑图 '+P.num(k)+' '+h(p.cn)+' 的规格">'+icon('pen')+'<span>规格</span></button></div>':body
 }
 function library(){
   popup('植物选材 · '+F.plants.length+' 项','<div class="pad"><input type="search" id="search" placeholder="名称、科属、拉丁名、性状或统一编号" aria-label="搜索材料"><div class="between"><p id="matches" class="hint"></p><label><input id="eligible" type="checkbox">仅看常规核查项</label></div><div id="browse"></div></div>')
   function run(){
    const r=F.search($('#search').value),list=r.items.filter(p=>!$('#eligible').checked||p.gate==='常规核查')
    $('#matches').textContent=list.length+' 项　'+(r.reason||'先核实材料和规格，再手动种植')
    $('#browse').innerHTML=list.map(p=>item({mid:p.mid},null)).join('')||'<p class="hint">无匹配项，请修改检索条件。</p>'
    $('#browse').scrollTop=0
   }
   $('#search').oninput=$('#eligible').onchange=run;run();$('#search').focus()
 }
 const jump=p=>'<a class="jump" href="index.html#atlas/'+p.mid+'" target="_blank" rel="noopener">图鉴与依据 ↗</a>'
 function spec(p,index=-1,one=-1,copyFrom=-1,focus=''){
   if(!p)return
   const edit=index>=0,k=edit?index:d.spec.length,v=d.spec[edit?k:copyFrom]||{}
   const count=edit?d.points.filter(a=>a[0]===k).length:0
   const need=p.gate!=='常规核查'||p.level!=='种级'
   const range=one>=0?'仅修改第 '+(one+1)+' 株。相同规格会共用图号，不同规格分列。':
    edit?'图 '+P.num(k)+' · 同步修改本图号的 '+count+' 株，其他图号不变。':
    copyFrom>=0?'从图 '+P.num(copyFrom)+' 复制，调整后作为新图号种植。':'请按苗源和设计阶段填写，图鉴参考值保持原样。'
   form(p.cn+(one>=0?' · 单株规格':edit?' · 修改规格':' · 新增规格'),
    '<div class="between"><i>'+h(p.latin)+'</i>'+jump(p)+'</div><p class="specScope">'+range+'</p>'+
    '<div class="fields">'+input('h','株高 cm',v.h??'',1,6000)+input('w','冠幅 cm',v.w??'',5,3000)+
    input('spacing','株距 cm · 组植中心距',v.spacing??'',5,3000)+select('layer','层次',v.layer||'auto',P.layer)+
    '<label>地区 / 苗圃（选填）<input name="region" type="text" maxlength="36" placeholder="如 北京海淀" value="'+h(v.region)+'"></label>'+
    '<label>规格年份（选填）<input name="year" type="number" min="1000" max="9999" step="1" placeholder="如 2027" value="'+(v.year??'')+'"></label>'+
    '<label>图面代表色<input type="color" name="color" value="'+(v.color||'#699262')+'"></label>'+
    '<label>预期花月（选填）<input name="expect" maxlength="48" placeholder="如 5,6,9" value="'+(v.months||[]).join(',')+'"></label></div>'+
    '<p class="hint">冠幅决定平面圆径，株高用于分析。修改株距只影响后续组植，不移动现有植株。预期花月仅用于本方案。</p>'+
    '<div class="specRefs">'+h([p.family_cn,p.genus_cn,p.level,p.gate].join(' · '))+'<br>'+h(p.care.caution)+
    '<details><summary>图鉴参考 · 株高与生态习性</summary>株高 cm　'+h(p.traits.height||'待核')+'<br>冠幅 cm　'+h(p.traits.width||'待核')+'<br>'+h(p.ecology)+'<br>北京花期证据　'+h(p.traits.bj||'未列')+'</details></div>'+
    (need?'<label class="warn"><input type="checkbox" name="review" required>已阅读限制，仅作方案推演，采购前另核身份、来源与适用性。</label>':''),
    x=>{
     const expect=x.expect.trim(),mm=expect?[...new Set(expect.split(/[、,，\s]+/).map(Number))].sort((a,b)=>a-b):[]
     if(mm.some(n=>!Number.isInteger(n)||n<1||n>12))throw Error('请填写 1 到 12 的月份，以逗号分隔')
     if(mm.length&&['裸','无','竹'].includes(p.bloom[0].state))throw Error('此类材料不纳入常规花期统计')
     const record={...v,months:mm,mid:p.mid,w:+x.w,h:+x.h,spacing:+x.spacing,layer:x.layer,color:x.color,source:'手动设定'}
     if(x.region.trim())record.region=x.region.trim();else delete record.region
     if(x.year)record.year=+x.year;else delete record.year
     const next=clone(d),target=P.applySpec(next,k,record,one)
     if(edit&&target===k&&next.spec[k].source===v.source&&JSON.stringify(next.spec[k])===JSON.stringify(v))return
     P.validate(next)
     if(!edit){selected=-1;active=target;tool='add';mode='plan'}
     else if(one>=0){selected=one;active=target}
     else if(!resumeList){selected=-1;active=target}
     commit(next)
     if(!resumeList)$('#palette [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    },edit?'应用规格':'加入并种植')
   if(focus){const el=modal.querySelector('[name="'+focus+'"]');el.focus();el.select()}
 }
 function setup(fresh){
  form(fresh?'新建花境':'场地与边界','<div class="fields"><label class="full">方案名称<input name="title" required maxlength="48" value="'+h(fresh?'我的花境':d.title)+'"></label>'+
   input('L','长度 m',fresh?10:d.length/100,.5,100,.01)+input('D','宽度 m',fresh?10:d.depth/100,.5,100,.01)+select('shape','边界',fresh?'rect':'keep',{...(!fresh?{keep:'保留并缩放现有边界'}:{}),rect:'矩形',wave:'自然曲线',island:'岛状',angle:'L 形'})+
   (fresh?'':select('scale','植株与避让区位置','stay',{stay:'保留原坐标',move:'随长宽等比率调整坐标'}))+'</div><p class="hint">'+(fresh?'建立空白场地，将替换本机当前草稿。可撤销，请先保存需要长期保留的方案。':'仅调整场地与位置，苗木规格不变。越界株会标出并保留。避让区若不再位于内部，请先移除后重设。')+'</p>'+
   (fresh?button('example','载入夏日花径示例'):'<div class="buttons">'+button('hole','新增矩形避让区')+'</div>'+d.holes.map(([x,y,w,l],i)=>'<div class="between"><span>避让 '+(i+1)+'　'+x+', '+y+' cm　'+w+' × '+l+' cm</span><button type="button" data-hole="'+i+'">移除</button></div>').join('')),
   x=>{
    const L=Math.round(+x.L*100),H=Math.round(+x.D*100),d2=fresh?P.blank(L,H):clone(d)
    const X=u=>Math.round(u*L/d.length),Y=v=>Math.round(v*H/d.depth)
    if(x.shape==='keep')d2.outline=d.outline.map(([u,v])=>[X(u),Y(v)])
    else{d2.outline=B.preset(x.shape,L,H);d2.smooth=['wave','island'].includes(x.shape)}
    if(x.scale==='move'){
      for(const r of d2.points){r[1]=X(r[1]);r[2]=Y(r[2])}
      d2.holes=d2.holes.map(([u,v,w,h])=>[X(u),Y(v),X(w),Y(h)])
    }
    Object.assign(d2,{title:x.title.trim(),length:L,depth:H})
    commit(d2,true)
   })
 }
 function hole(){
   form('新增避让区','<p class="hint">从场地左上角起算，向右为 X，向下为 Y。避让区不参与组团或种植。</p><div class="fields">'+input('x','左上 X（m）',1,.01,100,.01)+input('y','左上 Y（m）',1,.01,100,.01)+input('w','长度 m',1,.01,100,.01)+input('h','宽度 m',1,.01,100,.01)+'</div>',
    v=>change(o=>o.holes.push(['x','y','w','h'].map(k=>Math.round(v[k]*100)))))
 }
 let lastSize=''
 // 手势期间保留场地与植株节点，只更新变换、网格及标尺。
 let frame=0,settle=0
 function moveCamera(){
  clearTimeout(settle)
  if(!frame)frame=requestAnimationFrame(()=>{
   frame=0
   const w=board.clientWidth,H=board.clientHeight
   if(!w||!H||!cam)return
   const layers=board.querySelectorAll('[data-world]')
   if(!layers.length||lastSize!==w+'x'+H)return draw()
   const {x,y,z}=cam
   for(const g of layers)g.setAttribute('transform','translate('+x+' '+y+') scale('+z+')')
   const rulers=G.guides(d,w,H,cam,grid)
   board.querySelector('[data-grid]').innerHTML=rulers.gridLines
   board.querySelector('[data-scale]').innerHTML=rulers.scale
   $('#ratio').textContent=Math.round(z/G.fit(d,w,H,38).z*100)+'%'
  })
  settle=setTimeout(()=>{if(!drag)draw()},140)
 }
 function draw(preview=d){
   cancelAnimationFrame(frame);frame=0;clearTimeout(settle)
   const w=board.clientWidth,H=board.clientHeight
   if(w<=76||H<=76)return
   if(lastSize!==w+'x'+H)cam=null
   lastSize=w+'x'+H
   const fit=G.fit(d,w,H,38);cam??=fit
   const g=G.scene(preview,w,H,cam,{mode,tool,selected,labels,grid})
   board.innerHTML=g.content;board.dataset.tool=tool
   if(node>=0)board.querySelector('[data-node="'+node+'"]')?.classList.add('active')
   $('#ratio').textContent=Math.round(cam.z/fit.z*100)+'%'
   if($('#gcount'))$('#gcount').textContent=g.groups+' 个组团'
 }
 function render(){
   const m=D.stats(d),p=d.spec[active]
   if(!p)active=d.spec.length?0:-1
   if(!d.points[selected])selected=-1
   const v=d.spec[active]
   $('#name').textContent=d.title
   $('#size').innerHTML=icon('size')+fmt(d.length/100)+' × '+fmt(d.depth/100)+' m'
   $('#nKinds').textContent=new Set(d.spec.map(x=>x.mid)).size
   const counts=d.spec.map(()=>0);d.points.forEach(r=>counts[r[0]]++)
   const pos=$('#palette').scrollTop,side=$('#palette').scrollLeft
   $('#palette').innerHTML=d.spec.map((x,i)=>item(x,i,counts[i])).join('')||'<p class="pad hint">从「选材」添加第一项植物。</p>'
   $('#palette').scrollTop=pos;$('#palette').scrollLeft=side
   $('#inspector').innerHTML=v?'<div class="between"><b>'+P.num(active)+'　'+h(P.plant(v).cn)+'</b>'+jump(P.plant(v))+'</div><p>高 '+v.h+' · 冠幅 '+v.w+' · 株距 '+v.spacing+' cm · '+P.layer[v.layer]+h([v.region,v.year].filter(Boolean).map(x=>' · '+x).join(''))+'</p><div class="buttons">'+button('spec','改规格')+button('variant','另建规格')+button('plant','种植','solid')+(!counts[active]?button('drop','移除'):'')+'</div>':''
   $('#totals').innerHTML='<span>有效面积 <b>'+fmt(m.info.area)+'</b> ㎡</span><span><b>'+m.rows.length+'</b> 项材料</span><span><b>'+d.points.length+'</b> 株</span>'+(m.info.out.length?button('issue',m.info.out.length+' 株越界','warn'):'<span>株心均在界内</span>')
   $('#context').innerHTML=tool==='border'?'<span>拖动白点，点绿点插入</span><label><input type="checkbox" id="round" '+(d.smooth?'checked':'')+'>平滑</label>'+button('dropNode','删除所选点')+button('hole','避让区')+button('select','完成','solid'):
    mode==='bubble'?'<span id="gcount"></span><label>连接净距 <input id="gap" type="range" min="0" max="100" value="'+d.gap+'"> <output>'+d.gap+' cm</output></label>'+button('export','导出泡泡图'):
    tool==='add'?'<span>点击画布放置　'+(v?h(P.plant(v).cn):'')+'</span>'+select('batch','',batch,{1:'单株',3:'三株组植',7:'七株组植'})+button('select','完成','solid'):
    selected>=0?'<span>第 '+(selected+1)+' 株　'+h(P.plant(v).cn)+'　('+d.points[selected][1]+', '+d.points[selected][2]+') cm</span>'+button('single','单株规格')+button('position','输入坐标')+button('remove','删除'):''
   all('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===tool))
   all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
   for(const [k,on] of Object.entries({grid,label:labels}))$('[data-act="'+k+'"]').setAttribute('aria-pressed',on)
   $('[data-act=undo]').disabled=!history.length;$('[data-act=redo]').disabled=!future.length
   $('[data-act=remove]').disabled=selected<0
   $('#instruction').textContent=mode==='bubble'?'同材料相邻冠幅连接，越界株不合并。切回种植平面编辑。':'滚轮缩放 · 空格或拖动空白处平移 · 双击空白适配全图'
   draw()
 }
 function locate(x,y){return [Math.round((x-cam.x)/cam.z),Math.round((y-cam.y)/cam.z)]}
 function zoom(factor,u=board.clientWidth/2,v=board.clientHeight/2){
   if(!cam)return
   const min=G.fit(d,board.clientWidth,board.clientHeight,38).z
   const z=Math.min(min*24,Math.max(min*.25,cam.z*factor))
   cam={x:u-(u-cam.x)*z/cam.z,y:v-(v-cam.y)*z/cam.z,z};moveCamera()
 }
 function place(x,y){
   const v=d.spec[active];if(!v)return library()
   const info=P.inspect(d),arr=[]
   for(let i=0;i<batch;i++){
    const a=(i-1)*Math.PI/(batch===3?2:3),r=i?v.spacing:0
    const u=Math.round(x+r*Math.cos(a)),w=Math.round(y+r*Math.sin(a))
    if(!info.within(u,w))throw Error('株心落在边界外或避让区，未添加本组')
    if(d.points.some(z=>z[1]===u&&z[2]===w))throw Error('有株心重合，请调整位置')
    arr.push([active,u,w])
   }
   change(n=>n.points.push(...arr))
 }

 const local=e=>{const r=board.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 board.onwheel=e=>{
   e.preventDefault()
   if(drag||!cam||!e.deltaY)return
   const px=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?board.clientHeight:1)
   zoom(Math.exp(-Math.max(-.28,Math.min(.28,px*.0015))),...local(e))
 }
 board.onpointerdown=e=>{
   if(drag||e.button>1)return
   if(frame||settle)draw()
   const [u,v]=local(e),[x,y]=locate(u,v)
   const pan=space||e.button===1||tool==='pan'
   let kind='pan',id=-1
   if(!pan&&tool==='border'){
     if(e.target.dataset.insert!=null){
      const i=+e.target.dataset.insert
      try{change(n=>n.outline.splice(i+1,0,[x,y]));node=i+1;draw()}catch(err){notify(err.message)}
      return
     }
     if(e.target.dataset.node!=null){kind='node';node=id=+e.target.dataset.node}
   }else if(!pan&&mode==='plan'){
    if(tool==='add')kind='place'
    else{
     let best=Infinity
     d.points.forEach(([k,a,b],j)=>{
       const dist=Math.hypot(a-x,b-y)
       if(dist<=Math.max(7/cam.z,d.spec[k].w/2)&&dist<best){best=dist;id=j}
     })
     if(id>=0){kind='move';selected=id;active=d.points[id][0]}
    }
   }
   board.setPointerCapture(e.pointerId)
   drag={pointer:e.pointerId,kind,id,u,v,x,y,origin:{...cam},next:null,moved:false}
 }
 board.onpointermove=e=>{
   const [u,v]=local(e),[x,y]=locate(u,v)
   $('#xy').textContent='X '+(x/100).toFixed(2)+'　Y '+(y/100).toFixed(2)+' m'
   if(!drag||drag.pointer!==e.pointerId)return
   const a=drag
   if(!a.moved&&Math.hypot(u-a.u,v-a.v)<3)return
   a.moved=true
   if(a.kind==='pan'||a.kind==='place'){cam.x=a.origin.x+u-a.u;cam.y=a.origin.y+v-a.v;moveCamera();return}
   const next=clone(d)
   if(a.kind==='node'){
    const snap=(n,max)=>n<6/cam.z?0:max-n<6/cam.z?max:n
    next.outline[a.id]=[snap(x,d.length),snap(y,d.depth)]
   }else{
     const point=next.points[a.id]
     point[1]+=x-a.x;point[2]+=y-a.y
   }
   a.next=next;draw(next)
 }
 board.onpointerup=e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  const a=drag;drag=null
  try{
   if(a.next)commit(a.next)
   else if(a.kind==='place'&&!a.moved)place(a.x,a.y)
   else{if(!a.moved&&a.kind==='pan')selected=-1;render()}
  }catch(err){render();notify(err.message)}
 }
 board.onpointercancel=()=>{drag=null;render()}
 board.ondblclick=()=>{if(tool==='select'&&selected===-1){cam=null;draw()}}
 function remove(){
  if(selected<0)return
  const i=selected;selected=-1;change(n=>n.points.splice(i,1))
 }
 function position(id=selected){
  if(!d.points[id])return
  const [k,x,y]=d.points[id]
  form('第 '+(id+1)+' 株 · '+P.plant(d.spec[k]).cn,'<div class="fields">'+input('x','X 坐标 cm',x,0)+input('y','Y 坐标 cm',y,0)+'</div>',r=>{
    if(!P.inspect(d).within(+r.x,+r.y))throw Error('请移至边界内并避开障碍')
    tool='select';mode='plan';active=k;selected=id
    change(n=>{n.points[id][1]=+r.x;n.points[id][2]=+r.y})
   })
 }
 let report='plan',xml='',matrix
 function output(k){
   const table=k==='flower'||k==='list',out=P.inspect(d).out.length
   if(!d.points.length&&table){if(modal.open&&$('[name=report]'))$('[name=report]').value=report;return notify('请先种植，再生成表格')}
   report=k
   const used=k==='list'?D.stats(d).specs:[]
   function cell(j,i,v){
    if(k!=='list'||![0,6,7,8].includes(i))return h(v)
    const {k:code,p}=used[j-1],f={6:'h',7:'w',8:'spacing'}[i]
    return '<button data-edit="'+code+'" class="editCell" aria-label="'+h(p.cn)+' '+(f?matrix[0][i]:'编辑规格')+'"'+
      (f?' data-focus="'+f+'"':'')+'>'+h(v)+(f?'':icon('pen'))+'</button>'
   }
   if(table)matrix=D.table(d,k)
   else xml=D.graphic(d,k,labels)
   popup('设计成果 · '+d.title,'<div class="exportbar">'+select('report','',k,D.titles)+'<div class="buttons">'+(table?button('copy','复制到 Excel')+button('csv','下载 CSV')+button('excel','两表 XLSX','solid'):button('svg','下载 SVG')+button('png','下载 PNG','solid'))+'</div></div>'+
   (out?'<p class="warn">有 '+out+' 株越界，计入清单和分析，未并入泡泡图。请先处理再定稿。</p>':'')+
   (table?'<div class="scroll"><table>'+matrix.map((r,j)=>'<tr>'+r.map((v,i)=>j?'<td class="'+(k==='flower'&&i>=4&&i<16?({京:'local',同:'local',异:'part',参:'other'}[v[0]]||''):'')+'">'+cell(j,i,v)+'</td>':'<th>'+h(v)+'</th>').join('')+'</tr>').join('')+'</table></div><div class="pad hint">'+(k==='flower'?D.legend:'点击图号、株高、冠幅或株距可编辑该图号的规格。不同苗源或年份可在配置栏另建规格。')+'<textarea hidden id="raw" readonly></textarea></div>':'<div id="graphic">'+xml+'</div>'),true)
 }
 const filename=()=>d.title.replace(/[\\/:*?"<>|]/g,'_')
 async function copy(){
  const str=D.text(matrix)
  try{await navigator.clipboard.writeText(str);notify('表格已复制，可粘贴至 Excel')}
  catch{
    const area=$('#raw');area.hidden=false;area.value=str;area.select()
    if(document.execCommand('copy')){area.hidden=true;notify('表格已复制')}
    else notify('请按 Ctrl+C 复制选中的表格')
  }
 }
 async function act(k){
   const name=filename()+'-'+D.titles[report]
   switch(k){
   case 'new':setup(true);break
   case 'site':setup(false);break
   case 'example':commit(P.example(),true);close();active=0;mode='plan';render();break
   case 'hole':hole();break
   case 'issue':popup('越界株清单','<div class="pad">'+P.inspect(d).out.map(o=>'<div class="between"><span>第 '+(o.id+1)+' 株 · '+h(P.plant(d.spec[o.k]).cn)+'　('+o.x+', '+o.y+') cm</span><button data-fix="'+o.id+'">移入场地 →</button></div>').join('')+'</div>');break
   case 'library':library();break
   case 'variant':spec(P.plant(d.spec[active]),-1,-1,active);break
   case 'single':if(selected>=0)spec(P.plant(d.spec[active]),active,selected);break
   case 'spec':spec(P.plant(d.spec[active]),active);break
   case 'drop':if(active>=0&&!d.points.some(p=>p[0]===active))change(n=>{n.spec.splice(active,1);n.points.forEach(p=>{if(p[0]>active)p[0]--})});break
   case 'plant':tool='add';mode='plan';selected=-1;render();break
   case 'dropNode':if(!d.outline[node])throw Error('先点选白色节点');change(n=>n.outline.splice(node,1));node=-1;break
   case 'select':tool='select';node=-1;render();break
   case 'undo':case 'redo':undo(k==='undo');break
   case 'fit':cam=null;draw();break
   case 'plus':case 'minus':zoom(k==='plus'?1.3:1/1.3);break
   case 'remove':remove();break
   case 'position':position();break
   case 'label':labels=!labels;render();break
   case 'grid':grid=!grid;render();break
   case 'close':close();break
   case 'open':$('#file').click();break
   case 'json':D.download(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),filename()+'.json');break
   case 'export':output(mode);break
   case 'png':await D.png(xml,name);break
   case 'svg':D.download(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}),name+'.svg');break
   case 'csv':D.download(new Blob(['\ufeff'+D.text(matrix,true)],{type:'text/csv;charset=utf-8'}),name+'.csv');break
   case 'excel':D.download(Workbook.make(d),filename()+'-花期与苗木.xlsx');break
   case 'copy':await copy();break
   case 'help':popup('使用帮助','<div class="pad"><p>① 点击场地尺寸设置长宽和形状。白点可拖动，绿点可加点。避让区按左上角坐标设置。</p><p>② 从图鉴或「选材」手动确认规格。点击配置行的「规格」或苗木表的尺寸可修改同图号植株。「另建规格」可为同种植物添加不同苗源或年份。选中一株后点「单株规格」可单独修改。选择种植，点空白处放置。选择模式可拖动株心或输入坐标。</p><p>③ 滚轮围绕指针缩放，空格拖动或中键平移。Ctrl+Z 撤销、Ctrl+Y 重做，Delete 删除选中株。越界清单可逐一移回。</p><p>④ 泡泡图按同材料冠幅之间的净距分组，不跨越避让区。用滑块调节连接范围。株心在界内才参与分组。</p><p>⑤ 成果按全图导出，不受视口缩放影响。保存方案为 JSON，可重新导入。每份方案最多 '+P.MAX+' 株，本机只自动保存最后一份。旧版草图可直接导入，支持 FS 系列 v1–v4 文件。</p></div>');break
   }
 }
 document.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b||b.disabled)return
   const a=b.dataset
   try{
    if(a.act)await act(a.act)
    else if(a.mode){tool='select';mode=a.mode;selected=node=-1;render()}
    else if(a.tool){if(a.tool!=='pan')mode='plan';tool=a.tool;selected=node=-1;if(tool==='add'&&active<0)library();render()}
    else if(a.edit!=null){
     const k=+a.edit,sc=$('#modal .scroll')
     if(sc)resumeList={k,left:sc.scrollLeft,top:sc.scrollTop}
     spec(P.plant(d.spec[k]),k,-1,-1,a.focus)
    }
    else if(a.report)output(a.report)
    else if(a.mid)spec(F.byId.get(a.mid))
    else if(a.spec!=null){active=+a.spec;selected=-1;render()}
    else if(a.fix!=null)position(+a.fix)
    else if(a.hole!=null){change(n=>n.holes.splice(+a.hole,1));close()}
   }catch(err){notify(err.message)}
 })
 document.addEventListener('change',async e=>{
  const f=e.target
  try{
    if(f.id==='round')change(n=>n.smooth=f.checked)
    if(f.name==='batch')batch=+f.value
    if(f.id==='gap')change(n=>n.gap=+f.value)
    if(f.name==='report')output(f.value)
    if(f.id==='file'){
      const file=f.files[0];f.value='';if(!file)return
      if(file.size>5000000)throw Error('文件超过 5 MB，请核对方案')
      const next=await P.load(await file.text())
      form('导入方案','<p>'+h(next.title)+' · '+next.points.length+' 株，越界 '+P.inspect(next).out.length+' 株。导入将替换当前草稿，可撤销。</p>',()=>{
       mode='plan';active=0;commit(next,true)
      },'确认导入')
    }
  }catch(err){render();notify(err.message)}
 })
 document.oninput=e=>{if(e.target.id==='gap')e.target.nextElementSibling.textContent=e.target.value+' cm'}
 document.onkeydown=e=>{
  if(modal.open||drag||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  if(e.key===' '){e.preventDefault();space=true}
  if(e.key==='Delete')remove()
  if(e.key==='Escape'){tool='select';selected=node=-1;render()}
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();undo(e.key.toLowerCase()==='z'&&!e.shiftKey)}
 }
 window.onblur=()=>space=false
 document.onkeyup=e=>{if(e.key===' ')space=false}
 try{
  const cache=localStorage.getItem(key);baseline=cache
  if(cache){d=P.validate(JSON.parse(cache));$('#save').textContent='已存本机'}
  else $('#save').textContent='示例方案'
 }catch{locked=true;$('#save').textContent='存储不可用 · 请保存 JSON'}
 render()
 new ResizeObserver(()=>draw()).observe(board)
 const ask=new URLSearchParams(location.search).get('mid')
 if(ask){historyReplace();spec(F.byId.get(ask))}
 function historyReplace(){try{window.history.replaceState(null,'',location.href.split('?')[0])}catch{}}
 return {snapshot:()=>clone(d),camera:()=>({...cam})}
})()
