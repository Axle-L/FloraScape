'use strict'
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)), F=Flora
const h=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','>':'&gt;','<':'&lt;','"':'&quot;',"'":'&#39;'}[k]))
const icons={
 search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 list:'M3 5h3M10 5h11M3 12h3M10 12h11M3 19h3M10 19h11',
 compare:'M3 8h16l-4-4M21 16H5l4 4',migration:'M4 10a8 8 0 1 1 1 7M4 4v6h6M12 8v5l3 2',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
 plus:'M12 5v14M5 12h14',tick:'m4 12 5 5 11-11',close:'m6 6 12 12M6 18 18 6',
 leaf:'M5 18C1 8 10 5 21 3c0 10-2 20-16 15ZM3 21 16 9',
 flower:'M10 9C4 0 20 0 14 9 23 3 24 19 15 14 21 23 4 23 9 14 0 19 1 3 10 9ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 next:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',out:'M7 17 18 6M8 6h10v10',pic:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M15 9h.5'
}
const icon=k=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const link=(url,t)=>/^https?:\/\//.test(url)?'<a class="ref" href="'+h(url)+'" target="_blank" rel="noopener noreferrer">'+h(t)+' ↗</a>':h(t)
const main=$('#main'),dlg=$('#detail'),compareKey='florascape-rc1-compare'
let chosen=[],timer,current,tab,view=0,page='',focusCard,backTo=''
const today=new Date().getMonth()+1
const defaults=()=>({q:'',group:'全部',sun:'',water:'',organ:'',work:'',level:'',photo:'',status:'',bloom:'',sort:'推荐顺序',layout:'grid',limit:24,open:false,month:today})
let s=defaults()
try{let a=JSON.parse(localStorage.getItem(compareKey));if(Array.isArray(a))chosen=[...new Set(a.filter(i=>F.byId.has(i)))].slice(0,3)}catch{}
function toast(t){
 (dlg.open?dlg:document.body).append($('#toast'));$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3200)
}
function nav(){
 $('#mig').innerHTML=icon('migration')+'旧版迁移'
 $('#compare').innerHTML=icon('compare')+'对比 <b>'+chosen.length+'</b>'
 all('header a:not(.logo)').forEach(a=>a.hash==='#'+page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
}
function pick(p,wide=false){
 const yes=chosen.includes(p.mid),t=yes?'移出对比':'加入对比'
 return '<button data-pick="'+p.mid+'" class="'+(wide?'btn':'pick')+'" title="'+t+'" aria-label="'+h(p.cn)+' '+t+'" aria-pressed="'+yes+'">'+icon(yes?'tick':'plus')+(wide?t:'')+'</button>'
}
function saveCompare(a){
 if(a.length>3){toast('最多对比 3 项，请先移出一项');return false}
 chosen=a
 try{localStorage.setItem(compareKey,JSON.stringify(a))}catch{toast('存储不可用，仅本次浏览有效')}
 nav()
 all('[data-pick]').forEach(b=>b.outerHTML=pick(F.byId.get(b.dataset.pick),b.classList.contains('btn')))
 if(page==='compare')compare()
 return true
}
function thumb(p){
 const i=F.live(p)[0]
 return i?'<img loading="lazy" decoding="async" src="'+i.src+'" alt="'+h(p.cn+' · '+i.scope+' · '+i.view)+'">':'<span class="placeholder">'+icon('leaf')+('暂无开放图')+'</span>'
}
document.addEventListener('error',e=>{
 if(e.target.tagName!=='IMG')return
 const el=document.createElement('span');el.className='placeholder';el.textContent=e.target.alt+' · 图片未加载'
 e.target.replaceWith(el)
},true)
const category=['全部','草本花卉','乔木','灌木','藤本','观赏草','水湿生','蕨类','其他']
const opts=(a,x)=>a.map(t=>'<option '+(x==t?'selected':'')+'>'+h(t)+'</option>').join('')
const select=(k,label,a)=>'<label>'+label+'<select data-set="'+k+'"><option value="">全部</option>'+opts(a,s[k])+'</select></label>'
const months=Array.from({length:12},(_,i)=>i+1)
const titles={atlas:'植物图鉴',care:'植物养护',migrate:'旧版迁移',compare:'植物对比',sources:'数据来源与许可'}
function home(){
 const care=page==='care',hero=F.byId.get('FM-R0084'),i=F.live(hero)[0]
 main.innerHTML='<section class="hero"><div class="backdrop" style="background-image:url('+i.src+')"></div><div class="intro"><div class="eng">'+(care?'PLANT CARE':'PLANT ATLAS')+'</div><h1>'+titles[page]+'</h1><div class="search">'+icon('search')+'<input type="search" id="query" placeholder="搜索植物名、拉丁名、科属、性状或编号" aria-label="检索全部植物" autocomplete="off" value="'+h(s.q)+'"><kbd>/</kbd></div></div><a class="caption" href="#'+page+'/'+hero.mid+'">'+icon('leaf')+'松果菊 <i>Echinacea purpurea</i>'+icon('out')+'</a></section>'+
 (care?'<div class="monthrow">'+Pro.monthSummary()+'</div>':'')+
 '<div class="categories">'+category.map(g=>'<button data-group="'+g+'">'+(g==='全部'?'全部植物':g)+'</button>').join('')+'</div>'+
 '<div class="toolbar"><div class="count" aria-live="polite"></div><div class="tools"><button class="btn" id="filters">'+icon('filter')+'筛选</button><select aria-label="排序" data-set="sort">'+opts(['推荐顺序','名称 A–Z','材料编号','图片数量'],s.sort)+'</select><div class="switch">'+['grid','list'].map((k,j)=>'<button data-layout="'+k+'" aria-label="'+(j?'列表视图':'网格视图')+'">'+icon(k)+'</button>').join('')+'</div></div></div>'+
 '<div class="filters">'+select('level','身份层级',['种级','仅按学名','基础类群','属或类型'])+select('photo','图片资料',['活株参考','馆藏标本'])+select('status','养护审核',['常规核查','复核','待筛'])+select('bloom','北京日期证据',months.map(m=>m+'月'))+Pro.filterUI()+'<button class="text" data-clear>清空筛选</button></div><div id="results"></div>'
 $('#query').oninput=e=>{s.q=e.target.value;s.limit=24;results()}
 $('#query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){if(F.search(s.q).reason?.startsWith('含消歧'))toast('请先核对下方的材料名称与学名');else $('#results .open')?.click()}}
 results()
}
function monthButtons(active){
 return '<div class="months">'+months.map(m=>'<button data-month="'+m+'" aria-pressed="'+(m===active)+'">'+m+'月</button>').join('')+'</div>'
}
function results(){
 const r=F.search(s.q),filters=[s.photo,s.level,s.bloom,s.status,s.sun,s.water,s.organ,s.work].filter(Boolean).length
 let a=r.items.filter(p=>Pro.match(p)&&(s.group==='全部'||s.group===p.group)&&(!s.level||p.level===s.level)&&(!s.photo||(F.live(p).some(i=>i.scope!=='馆藏标本')?'活株参考':'馆藏标本')===s.photo)&&(!s.status||p.gate===s.status)&&(!s.bloom||F.bj(p,parseInt(s.bloom))))
 if(s.sort==='名称 A–Z')a.sort((x,y)=>x.cn.localeCompare(y.cn,'zh-CN'))
 if(s.sort==='材料编号')a.sort((x,y)=>x.mid.localeCompare(y.mid))
 if(s.sort==='图片数量')a.sort((x,y)=>y.images.length-x.images.length)
 all('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===s.group))
 all('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===s.layout))
 $('.filters').hidden=!s.open
 $('#filters').setAttribute('aria-expanded',s.open)
 $('#filters').innerHTML=icon('filter')+'筛选'+(filters?' · '+filters:'')
 $('.count').innerHTML='共 <b>'+a.length+'</b> 项植物材料'+(filters||s.q||s.group!=='全部'?' <button class="text" data-clear>重置</button>':'')
 const hint=r.reason?'<div class="info">'+h(r.reason)+(r.legacy?'　<a href="#migrate">核对来源版本 →</a>':'')+'</div>':''
 $('#results').innerHTML=hint+(a.length?'<div class="cards '+s.layout+'">'+a.slice(0,s.limit).map(p=>card(p,r.hint)).join('')+'</div>'+(a.length>s.limit?'<button class="more btn" id="more">加载更多 · '+s.limit+' / '+a.length+icon('down')+'</button>':''):'<div class="empty">没有符合条件的植物。<button data-clear class="text">查看全部植物</button></div>')
}
function card(p,q){
 const i=F.live(p)[0],care=page==='care',task=p.months?.[s.month-1]
 const flag=i&&i.scope!=='本种参考'?'<small class="flag">'+h(i.scope)+'</small>':''
 const note=task&&care?Pro.task(task):''
 const meta=care?p.care.label+' · '+p.gate:[p.family_cn||p.family,p.genus_cn||p.genus].filter(Boolean).join('　·　')||p.level
 return '<article class="card" data-mid="'+p.mid+'"><a class="open" href="#'+page+'/'+p.mid+'"><div class="cover">'+thumb(p)+flag+'</div><div class="copy"><h3>'+h(p.cn)+'</h3><i>'+h(p.latin||p.mid)+'</i><div class="meta">'+h(meta)+(p.level!=='种级'?' · '+p.level:'')+'</div>'+note+(q&&p.hints.some(t=>F.norm(t)===q)?'<small>仅作检索线索，需核名</small>':'')+'</div></a>'+pick(p)+'</article>'
}
function rows(p,labels){
 return '<dl>'+Object.entries(labels).filter(([k])=>p[k]).map(([k,v])=>'<dt>'+v+'</dt><dd>'+h(p[k])+'</dd>').join('')+'</dl>'
}
function gallery(p){
 const list=F.live(p)
 if(!list.length)return '<div class="noimage">'+thumb(p)+'<p>当前未收录可公开的活株图，请按学名核对资料。</p></div>'
 return picture(list[view])+(list.length>1?'<div class="thumbs">'+list.map((i,n)=>'<button data-view="'+n+'" aria-label="'+h(i.view)+' '+(n+1)+'" aria-pressed="'+(n===view)+'"><img src="'+i.src+'" alt="'+h(i.view)+'"></button>').join('')+'</div>':'')
}
function picture(i){
 return '<figure><a href="'+i.src+'" target="_blank" rel="noopener"><img src="'+i.src+'" alt="'+h(i.subject+' · '+i.view)+'"></a><figcaption><b>'+h(i.scope)+' · '+h(i.view)+'</b><br>'+h(i.subject)+'<br>'+h(i.credit)+'　'+link(i.terms,i.license)+'　'+link(i.page,'原始页面')+'</figcaption></figure>'
}
function bloom(p){
 return Pro.timeline(p)+rows(p.traits,{bj:'北京花期证据',other:'异地参考',mixed:'观赏等记录',season:'季节线索',flower:'花色',leaf:'叶色',autumn:'秋色',fruit:'果色',habit:'株形',texture:'质感',height:'株高 cm',width:'冠幅 cm',role:'配置角色',fit:'适用条件',idea:'设计思路',caution:'提示'})+
 '<p class="fine">空缺月份不能解释为不开花。文献株高和花部色词来自机器提取，需核对原植物。株高、冠幅与预期月份可在花境方案内填写。</p>'
}
function carePanel(p){return Pro.care(p)}
function pane(p){
 if(tab==='care')return carePanel(p)
 if(tab==='bloom')return bloom(p)
 if(tab==='sources')return '<p>开放字段版。资料链接用于追溯，请按各自条款使用。</p>'+p.sources.map(n=>{const [id,scope,loc,url,t]=F.sources[n];return '<div class="source">'+link(url,id)+' · '+h(scope)+'<br><small>'+h(loc)+' '+h(t)+'</small></div>'}).join('')
 return tab==='eco'?Pro.eco(p):Pro.observations(p)
}

function detail(p){
 current=p
 if(dlg.contains($('#toast')))document.body.append($('#toast'))
 const heading='<div class="bar"><small>'+h(p.mid)+'　·　'+h(p.level)+'</small>'+('<a class="btn" href="design.html?mid='+p.mid+'" title="在花境工作台核对规格" style="align-items:center;white-space:nowrap;padding:0 8px" target="_blank" rel="noopener">用于花境</a>')+pick(p,true)+'<button id="close" aria-label="关闭">'+icon('close')+'</button></div>'
 const t='<h2 id="detailName">'+h(p.cn)+'</h2>'
 dlg.innerHTML=heading+(
 '<div class="spread"><aside>'+gallery(p)+'</aside><div class="record">'+t+'<i>'+h(p.latin)+'</i>'+Pro.identity(p)+'<p class="scope">'+h(p.care.scope)+' · '+p.gate+'</p><div class="tabs">'+Object.entries({atlas:'形态识别',eco:'生态习性',bloom:'花期观赏',care:'养护日历',sources:'依据'}).map(([k,label])=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+label+'</button>').join('')+'</div><section id="pane">'+pane(p)+'</section></div></div>')
 if(!dlg.open)dlg.showModal()
 document.body.classList.add('modal')
 dlg.scrollTop=0
}
function compare(){Pro.comparison()}
function sources(){
 main.innerHTML='<section class="section prose"><h1>数据来源与许可</h1><p>开放字段版 · 310 项植物材料。中文标签用于检索，种名不证明园艺品种。</p><p>分类按 Kew WCVP 核对。欧洲生态指示值和英爱月份用于异地对照。北京日期含多年平均始花和单日见花，不能推定整月。识别线索与分组养护由项目编写，供现场核对，具体操作需核实苗源、场地与规范。</p><p>1,262 张图像各自授权，含 5 张馆藏标本。署名与文件变更见逐图表，卡片和横幅显示时裁切。横幅使用 '+h(F.live(F.byId.get("FM-R0084"))[0].credit)+' · '+link(F.live(F.byId.get("FM-R0084"))[0].page,'松果菊')+' · '+link(F.live(F.byId.get("FM-R0084"))[0].terms,'CC0 1.0')+'。</p><p><a href="data/photos.csv">逐图署名表</a>　<a href="data/names.csv">中文检索依据</a>　<a href="data/taxa.csv">分类索引</a>　<a href="THIRD_PARTY_NOTICES.md">来源、许可与变更</a></p><p>外部来源链接仅在点击时联网。花境设计共享材料编号和花期依据，手动设置的苗木参数仅在方案中生效。</p><a class="ref" href="#atlas">返回图鉴 →</a></section>'
}
const path=()=>location.hash.slice(1).split('/')
function route(){
 let [n,k,extra]=path()
 if(n==='site'){location.replace('#atlas');return}
 if(n==='about')n='sources'
 if(n==='design'){location.replace('design.html');return}
 if(n==='legacy'){
   const p=k&&F.resolve(extra,k)
   if(!p){Migration.prefill(extra||'',k);toast('请核对来源版本和旧编号')}
   location.replace(p?'#'+(['care','sources'].includes(path()[3])?path()[3]:'atlas')+'/'+p.mid:'#migrate');return
 }
 if(!Object.hasOwn(titles,n))n='atlas'
 const changed=page!==n
 if(changed){
   page=n;nav();document.title=titles[n]+' · FloraScape'
   if(n==='compare')compare()
   else if(n==='sources')sources()
   else if(n==='migrate')Migration.mount(main)
   else home()
   window.scrollTo(0,0)
 }
 if(k&&['atlas','care','sources'].includes(n)){
   const p=F.resolve(k)
   if(p){
     if(!dlg.open)focusCard=document.activeElement
     if(p.mid!==current?.mid)view=0
     tab=['bloom','eco'].includes(extra)?extra:n
     detail(p);return
   }
   Migration.prefill(k,'');location.replace('#migrate');toast('编号未匹配，请核对来源版本')
 }
 current=null
 if(dlg.open){document.body.append($('#toast'));dlg.close();document.body.classList.remove('modal');focusCard?.focus({preventScroll:true})}
 backTo=''
}
function closeCard(){
 if(backTo)history.back()
 else location.replace('#'+(page==='sources'?'atlas':page))
}
dlg.addEventListener('cancel',e=>{e.preventDefault();closeCard()})
dlg.addEventListener('click',e=>{
 if(e.target===dlg&&(e.clientX<dlg.getBoundingClientRect().left||e.clientX>dlg.getBoundingClientRect().right||e.clientY<dlg.getBoundingClientRect().top||e.clientY>dlg.getBoundingClientRect().bottom))closeCard()
})
document.addEventListener('click',e=>{
 const a=e.target.closest('a')
 if(a&&a.matches('.open,.caption,.mapped'))backTo=location.href
 if(a?.hash==='#migrate'&&F.search(s.q).legacy)Migration.prefill(s.q,'')
 if(a&&a.closest('nav, .head')&&a.hash==='#'+page){s=defaults();if(['atlas','care'].includes(page))home();window.scrollTo(0,0)}
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.pick){saveCompare(chosen.includes(d.pick)?chosen.filter(k=>k!==d.pick):chosen.concat(d.pick));return}
 if(b.id==='close'){closeCard();return}
 if(d.part){
   const list=F.live(current),ids=list.map((x,i)=>x.view.includes(d.part)?i:-1).filter(i=>i!==-1)
   view=ids.find(i=>i>view)??ids[0]??0;$('aside').innerHTML=gallery(current);$('aside').scrollIntoView({block:'nearest'});return
 }
 if(d.cmonth){s.month=+d.cmonth;compare();return}
 if(d.bmonth){s.month=+d.bmonth;$('#pane').innerHTML=pane(current);if(page==='care')$('.monthrow').innerHTML=Pro.monthSummary();if(page==='care'||s.work)results();if($('[data-set=work]'))$('[data-set=work]').parentNode.firstChild.textContent=s.month+'月养护';return}
 if(d.view){view=+d.view;$('aside').innerHTML=gallery(current);return}
 if(d.tab){
    history.replaceState(null,'','#'+(['eco','bloom'].includes(d.tab)?'atlas':d.tab)+'/'+current.mid+(['eco','bloom'].includes(d.tab)?'/'+d.tab:''))
    tab=d.tab;all('[data-tab]').forEach(z=>z.setAttribute('aria-pressed',z.dataset.tab===tab));$('#pane').innerHTML=pane(current);return
 }
 if(d.month){
   const fromYear=b.closest('.year')
   s.month=+d.month
   if(dlg.open){$('#pane').innerHTML=pane(current);if(fromYear)$('#pane').scrollIntoView({block:'start'})}
   if(page==='care')$('.monthrow').innerHTML=Pro.monthSummary()
   if(page==='care'||s.work)results()
   if($('.filters [data-set=work]'))$('.filters [data-set=work]').parentNode.firstChild.textContent=s.month+'月养护'
   return
 }
 if(b.id==='filters'){s.open=!s.open}
 else if(d.group){s.group=d.group;s.limit=24}
 else if(d.layout)s.layout=d.layout
 else if('clear' in d){s={...defaults(),month:s.month,layout:s.layout};home();return}
 else if(b.id==='more')s.limit+=24
 else return
 results()
})
document.addEventListener('change',e=>{const k=e.target.dataset.set;if(k){s[k]=e.target.value;s.limit=24;results()}})
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!dlg.open&&$('#query')&&document.activeElement!==$('#query')){e.preventDefault();$('#query').focus()}
})
window.addEventListener('hashchange',route)
route()
