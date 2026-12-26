// 旧编号只在明确版本下解析。原 JSON 与坐标单独保存，绝不把方案值覆盖到知识库。
const Migration=(()=>{
 const key='florascape-rc1-plan',ver=v=>v==='1.5.1'?'open':'atlas'
 let version='',input='',preview=null,serial=0
 function parsePlan(obj){
 const schema='FloraScape.sketch.v4',limit=100,B=BedLayout,ids=Array.from({length:14},(_,i)=>'FS'+String(i+1).padStart(6,'0'))
 const A={roles:{none:0,frame:1,main:2,weave:3,cover:4}},layers={auto:0,front:1,mid:2,back:3},light={none:0,sun:1,light:2,partial:3,shade:4}
 const Planting=(()=>{
 const modes={keep:'保留点位',drift:'连续漂带',beat:'节奏组团',matrix:'基质穿插'}
const clone=s=>JSON.parse(JSON.stringify(s))
 const defaults=()=>({mode:'drift',lead:'',repeat:3,gap:1,seed:37,months:[4,6,8,10],pins:[]})
 function valid(o,s){
  const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
  return o&&typeof o.mode==='string'&&Object.hasOwn(modes,o.mode)&&
   (o.lead===''||s.palette.includes(o.lead))&&int(o.repeat,2,5)&&[.9,1,1.15].includes(o.gap)&&int(o.seed,1,999999)&&
   Array.isArray(o.months)&&o.months.length===4&&new Set(o.months).size===4&&o.months.every(m=>int(m,1,12))&&
   Array.isArray(o.pins)&&new Set(o.pins).size===o.pins.length&&o.pins.every(id=>s.palette.includes(id))
 }
 function options(o,s){
  if(!valid(o,s))throw new Error('群落参数无效')
  return Object.fromEntries(Object.keys(defaults()).map(k=>[k,clone(o[k])]))
 }

 return {options,defaults}
 })()
 const initial=()=>({schema,title:'我的花境',smooth:false,month:0,study:Planting.defaults(),values:{}})
 const safeTitle=t=>typeof t==='string'&&t.trim()&&t.length<=24&&!/[\u0000-\u001f\ufffe\uffff]/.test(t)
function parse(obj){
 const good=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
 const check=x=>{if(!x)throw Error('无效方案')}
 const old=obj?.schema==='FloraScape.sketch.v1'
 const legacy=old||obj?.schema==='FloraScape.sketch.v2'
 check((legacy||obj?.schema==='FloraScape.sketch.v3'||obj?.schema===schema)&&good(obj.length,180,1200)&&good(obj.depth,80,500)&&typeof obj.light==='string'&&Object.hasOwn(light,obj.light))
 check(Array.isArray(obj.palette)&&obj.palette.length<=14&&new Set(obj.palette).size===obj.palette.length&&obj.palette.every(k=>ids.includes(k)))
 check(Array.isArray(obj.points)&&obj.points.length<=limit&&obj.values)
 const s=initial(false)
 s.length=obj.length;s.depth=obj.depth;s.light=obj.light;s.palette=[...obj.palette]
 for(const id of ids){
  const v=obj.values[id]
  check(v&&good(v.w,10,200)&&good(v.h,5,300)&&typeof v.color==='string'&&/^#[\da-f]{6}$/i.test(v.color))
  if(!old)check(typeof v.layer==='string'&&Object.hasOwn(layers,v.layer)&&Array.isArray(v.months)&&v.months.every(i=>good(i,1,12))&&v.months.length===new Set(v.months).size)
  if(!legacy)check(typeof v.role==='string'&&Object.hasOwn(A.roles,v.role))
  s.values[id]={w:v.w,h:v.h,color:v.color,layer:old?'auto':v.layer,months:old?[]:[...v.months],role:legacy?'none':v.role}
 }
 s.points=obj.points.map(row=>{
  check(Array.isArray(row)&&row.length===3&&s.palette.includes(row[0])&&good(row[1],0,s.length)&&good(row[2],0,s.depth))
  return [...row]
 })
 if(obj.schema===schema)s.study=Planting.options(obj.study,s)
 if(old){
  s.outline=B.preset('rect',s.length,s.depth)
  s.groups=s.points.map(()=>0)
  return s
 }
 check(safeTitle(obj.title)&&B.valid(obj)&&good(obj.month,0,12))
 check(Array.isArray(obj.groups)&&obj.groups.length===s.points.length)
 const map=new Map()
 obj.groups.forEach((g,i)=>{
  check(good(g,0,999999))
  if(g){check(!map.has(g)||map.get(g)===s.points[i][0]);map.set(g,s.points[i][0])}
 })
 return Object.assign(s,{title:obj.title,outline:obj.outline.map(a=>[...a]),smooth:obj.smooth,groups:[...obj.groups],month:obj.month})
}

 return parse(obj)
 }
 function lookup(v,id){
  if(typeof id!=='string'||!id.trim())throw Error('编号为空或类型不正确')
  const p=Flora.resolve(id,v)
  if(!p)throw Error('未匹配「'+id.slice(0,80)+'」，请确认来源版本与编号。原值已保留。')
  return {legacy:id,mid:p.mid}
 }
 async function inspect(value,v,includeParsed=false){
  if(v&&!Flora.versions.includes(v))throw Error('未知来源版本')
  if(!value.trim())throw Error('请先输入旧编号或方案')
  let obj
  if(/^\s*[\[{]/.test(value)){
   try{obj=JSON.parse(value)}catch{throw Error('JSON 已损坏，请核对原文件')}
  }else obj=value.trim().split(/[\s,，、;；]+/)
  if(Array.isArray(obj)){
    if(!obj.length||obj.length>224)throw Error('请输入 1 至 224 个编号')
    return {kind:'ids',rows:obj.map(id=>lookup(v,id))}
  }
  if(!/^FloraScape\.sketch\.v[1-4]$/.test(obj?.schema))throw Error('只支持原版花境 v1–v4 文件')
  const parsed=await parsePlan(obj,v)
  const rows=[],equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  function verify(ok){if(!ok)throw Error('解析前后实例、边界或方案参数不一致，已阻止写入')}
  function bed(a,b){
    verify(equal(a.points,b.points)&&equal(a.palette,b.palette)&&a.length===b.length&&a.depth===b.depth)
    if(a.outline)verify(equal(a.outline,b.outline)&&equal(a.groups,b.groups))
    for(const id of b.palette){
     const ref=lookup(v,id)
     for(const field of ['months','layer','color','w','h','role'])if(Object.hasOwn(a.values[id],field))verify(equal(a.values[id][field],b.values[id][field]))
     if(!rows.some(r=>r.legacy===id))rows.push({...ref,count:0})
    }
    for(const [id] of b.points)rows.find(r=>r.legacy===id).count++
  }
  bed(obj,parsed)
  return {kind:'plan',...(includeParsed?{parsed}:{}),version:v,raw:value,rows,schema:obj.schema,length:obj.length,depth:obj.depth,total:rows.reduce((a,r)=>a+r.count,0)}
 }
 function render(t){
  const el=$('#preview');if(!el)return
  const ids=[...new Set(t.rows.map(r=>r.mid))]
  el.innerHTML='<h3>'+(t.kind==='ids'?t.rows.length+' 个编号 · '+ids.length+' 项材料':h(t.schema)+' · '+t.length+' × '+t.depth+' cm · 已匹配 '+t.total+' 株')+'</h3>'+
   t.rows.map(r=>{const p=F.byId.get(r.mid);return '<a class="mapped" href="#atlas/'+p.mid+'"><code>'+h(r.legacy)+'</code><span>'+h(p.cn)+'<small>　'+p.mid+' · '+p.level+'</small></span><b>'+(r.count==null?'':r.count+' 株')+' ↗</b></a>'}).join('')+
   (t.kind==='plan'?'<p>仅建立编号对应表，原始方案全文保留。自设花期、尺寸、颜色和位置均为方案值。保存将替换新版的上一份预览。</p><div class="tools"><button class="btn primary" id="savePlan">保存到新版预览</button><button class="btn" id="getPlan">导出原方案 JSON</button></div>':ids.length<=3?'<button class="btn primary" id="useCompare">替换新版对比清单</button>':'')
  if($('#useCompare'))$('#useCompare').onclick=()=>{if(saveCompare(ids))location.hash='compare'}
  if($('#getPlan'))$('#getPlan').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([t.raw],{type:'application/json'}))
    a.download=t.schema+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }
  if($('#savePlan'))$('#savePlan').onclick=()=>{
    try{const raw=JSON.stringify(t);localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw Error();toast('已保存新版预览，原存档未变')}catch{toast('未能保存，请检查存储权限或空间')}
  }
 }
 function mount(el){
  el.innerHTML='<section class="section prose"><div class="eng">MIGRATION</div><h1>旧版迁移</h1><p>公开版仅接续 FS000001 至 FS000014。输入旧编号、对比清单，或选择旧版花境 JSON。来源不明时只接续两版一致的编号。原文件与旧存储始终保留。</p><label>来源版本　<select id="version"><option value="">不确定</option><option value="1.5.0">v1.5.0</option><option value="1.5.1">v1.5.1</option></select></label><textarea id="codes" rows="4" placeholder="例如 FS000002 或 FS000003" aria-label="旧编号或旧方案 JSON"></textarea><div class="tools"><button id="check" class="btn primary">预览迁移</button><label class="btn">选择 JSON<input hidden id="file" type="file" accept=".json"></label><button class="btn" id="restore">读取新版预览</button></div><details><summary>从浏览器读取旧存档</summary><p>仅在相同存储域可用。双击打开不同本地文件时，浏览器可能隔离存档，可在原版导出 JSON 后选择文件。</p><div class="tools"><button class="btn" data-read="compare">对比清单</button><button class="btn" data-read="bed">花境草图</button></div></details><div id="preview" aria-live="polite"></div></section>'
  const code=$('#codes'),v=$('#version')
  v.value=version;code.value=input
  if(preview)render(preview)
  function clear(){serial++;version=v.value;if(input.replace(/\r\n?/g,'\n')!==code.value)input=code.value;preview=null;$('#preview').textContent=''}
  function error(msg){clear();$('#preview').textContent=msg}
  async function run(){
   clear();const k=serial
   try{const t=await inspect(input,version);if(k===serial&&$('#preview'))render(preview=t)}
   catch(e){if(k===serial&&$('#preview'))error(e.message)}
  }
  v.onchange=code.oninput=clear
  $('#check').onclick=run
  $('#file').onchange=async e=>{
   const f=e.target.files[0];if(!f)return
   if(f.size>5e6)return error('文件过大，请检查所选方案')
   try{const raw=await f.text();input=raw;code.value=raw;run()}catch{error('无法读取文件')}
  }
  $('#restore').onclick=()=>{
   try{const a=JSON.parse(localStorage.getItem(key));if(!a||typeof a.raw!=='string'||!['',...Flora.versions].includes(a.version))throw Error()
   v.value=a.version;input=a.raw;code.value=a.raw;run()}catch{error('暂无可读取的新版预览')}
  }
  all('[data-read]').forEach(b=>b.onclick=()=>{
   const type=b.dataset.read
   if(type!=='bed'&&!v.value)return error('请先选择来源版本')
   const k=type==='bed'?'florascape-bed-v4':'florascape-'+ver(v.value)+'-compare-v1'
   try{const value=localStorage.getItem(k);if(value==null)throw Error();input=value;code.value=value;run()}catch{error('当前浏览器未读到旧存档，请选择导出的文件')}
  })
 }
 function prefill(id,v){input=id;version=Flora.versions.includes(v)?v:'';preview=null;serial++}
 return {mount,inspect,prefill}
})()
