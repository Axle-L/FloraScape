'use strict'
// 仅解释已审字段。一个空值不表示该性状不存在。
const Pro=(()=>{
 const light=['L < 4','4 ≤ L < 7','L ≥ 7'],water=['M < 4','4 ≤ M < 7','M ≥ 7']
 const bodyParts=['整体','枝干','叶','花','果','孢子','环境']
 const parts=p=>bodyParts.filter(t=>F.live(p).some(i=>i.view.includes(t)))
 const tokens=(v,k)=>{
  if(!k)return true
  if(!v)return false
  const n=Number(v.split(' ')[2])
  return (k.includes('≤')?n>=4&&n<7:k.includes('≥')?n>=7:n<4)
 }
 function filterUI(){
   return select('sun','欧洲光照 L',light)+select('water','欧洲水分 M',water)+select('organ','照片部位',bodyParts)+select('work',s.month+'月养护',['当月有专项','已有养护月历'])
 }
 function match(p){
   return tokens(p.light,s.sun)&&tokens(p.moisture,s.water)&&(!s.organ||parts(p).includes(s.organ))&&(!s.work||(s.work==='当月有专项'?p.months?.[s.month-1].focus:p.months))
 }
 function tag(t,k=''){return '<span class="token '+k+'">'+h(t)+'</span>'}
 function evidence(p,values){
  const keys=Array.from(new Set(values.flatMap(t=>String(t||'').split('|')).filter(Boolean)))
  return keys.length?'<div class="keys">'+keys.map(t=>{
   const hit=p.sources.map(i=>F.sources[i]).find(i=>i[0]===t)
   return hit?.[3]?link(hit[3],t):h(t)
  }).join('　')+'</div>':''
 }
 function identity(p){
  return '<div class="identity">'+[p.family_cn,p.genus_cn,p.life||p.layer].filter(Boolean).map(x=>tag(x)).join('')+'</div>'
 }
 function observations(p){
   return '<h3>识别观察清单</h3><div class="observe">'+[['茎叶与株形',p.vegetative,'leaf'],['花果与繁殖结构',p.reproductive,'flower']].map(([title,text,ic])=>'<div><b>'+icon(ic)+title+'</b><p>'+h(text)+'</p></div>').join('')+'</div>'+
    (parts(p).length?'<div class="parts"><span>对照照片</span>'+parts(p).map(t=>'<button data-part="'+t+'">'+t+'</button>').join('')+'</div><p class="fine">点击部位查看相应图例。请核对图片的分类范围。</p>':'')+
    '<h3>名称与分类</h3>'+rows(p,{scientific:'学名',family_cn:'科',family:'科名',genus_cn:'属',genus:'属名',alias:'参考别名',decision:'名称核对',life:'生活型',layer:'应用分组',old150:'v1.5.0',old151:'v1.5.1'})+rows({terms:p.names.filter(t=>t!==p.cn).join('、'),hints:p.hints.join('、')},{terms:'检索词',hints:'消歧线索'})+'<p class="fine">检索线索不直接作为正式别名。观察清单供现场比对，定种需核实实物。</p>'
 }
 function eco(p){
  const c=p.care
  return '<h3>生境与分布</h3><p class="summary">'+h(p.ecology)+'</p>'+rows(p,{habitat:'场地建议',climate:'主要生物群系',area:'分布',local_use:'应用线索'})+
   '<h3>种植条件</h3><div class="conditions">'+[['光照',p.light],['水分',p.moisture],['土壤',c.texture],['酸碱度',c.ph]].map(([title,v])=>'<div><b>'+title+'</b><span>'+(v?v.split('、').map(t=>tag(t)).join(''):'尚无适用分项资料')+'</span></div>').join('')+'</div>'+
   '<h3>现场核对</h3>'+rows(c,{exposure:'光环境',water:'根区水分',signs:'现场关注',winter:'越冬',caution:'使用提醒'})+'<p class="fine">欧洲 L、M 分别为光照和水分指示值，筛选按显示值分组，不能作为北京栽培阈值。缺值不按同属材料推算。</p>'
 }
 function strip(p){
   return '<div class="strip">'+p.bloom.map(b=>'<span class="state state-'+b.state+'" title="'+b.month+'月 · '+F.meaning[b.state]+'">'+b.state+(b.event?'※':'')+'</span>').join('')+'</div>'
 }
 function legend(list){
   const states=new Set(list.flatMap(p=>p.bloom?.map(x=>x.state)||[]))
   return '<div class="legend">'+Object.keys(F.meaning).filter(k=>states.has(k)).map(k=>'<span><b class="state state-'+k+'">'+k+'</b>'+F.meaning[k]+'</span>').join('')+(list.some(p=>p.bloom?.some(x=>x.event))?'<span>※ 北京平均始花或单日见花，不代表整月</span>':'')+'</div>'
 }
 function timeline(p){
   const t=p.bloom[s.month-1]
   return '<h3>开花日历</h3><div class="season">'+p.bloom.map(b=>'<button data-bmonth="'+b.month+'" aria-pressed="'+(b.month===s.month)+'" aria-label="'+b.month+'月 '+F.meaning[b.state]+'">'+b.month+'月<b class="state state-'+b.state+'">'+b.state+(b.event?'※':'')+'</b></button>').join('')+'</div>'+legend([p])+
   '<div class="monthnote"><strong>'+t.month+' 月 · '+F.meaning[t.state]+'</strong>'+(t.event?'　※ '+h(t.event):'')+evidence(p,[t.local_ids,t.other_ids])+'<div class="fine">巡查提示　'+h(t.climate)+'</div></div><p class="fine">点击月份查看来源。资料未列不代表不开花，多段记录不补齐间隔。</p>'
 }
 function care(p){
   const t=p.months[s.month-1],c=p.care
   return '<h3>北京巡查月历</h3>'+monthButtons(s.month)+
    '<section class="work"><div><strong>'+t.month+' 月 · '+h(t.phase)+'</strong>'+tag(c.label)+'</div>'+
    (t.focus?'<p class="priority">本月专项　'+h(t.focus)+'</p>':'')+
    rows(t,{trigger:'何时开始',inspection:'巡查重点',action:'建议操作',stop:'停止条件',follow:'后续检查',caution:'注意事项'})+'</section>'+
    '<details class="year"><summary>全年巡查安排 · 12 个月</summary><p class="fine">选月份查看执行条件。专项月份以深色标出。</p>'+p.months.map(m=>'<button class="'+(m.focus?'priority':'')+'" data-month="'+m.month+'"><b>'+m.month+' 月</b><span>'+h(m.phase)+'</span><span>'+h(m.focus||m.inspection)+'</span></button>').join('')+'</details>'+
    '<h3>日常养护</h3>'+rows(c,{exposure:'环境观察',water:'浇水',food:'施肥',prune:'修剪',winter:'越冬',planting:'栽植',signs:'现场关注',propagation:'繁殖'})+'<details><summary>当月养护依据</summary>'+evidence(p,[t.ids])+'</details>'
 }
 function monthSummary(){
   const p=F.plants[0],t=p.months[s.month-1]
   return '<div class="careheading"><b>北京巡查月历</b><span>'+h(t.phase)+'</span><small>按当月物候和现场条件调整</small></div>'+monthButtons(s.month)
 }
 function task(t){
   return '<div class="task"><b>'+t.month+' 月'+(t.focus?'专项':'巡查')+'</b>'+h(t.focus||t.inspection)+'</div>'
 }
 function matrix(list){
  const items=list.filter(p=>p.bloom)
  if(!items.length)return ''
  const row=(title,values)=>'<div><span>'+title+'</span>'+values+'</div>'
  const counts=months.map(m=>items.filter(p=>F.bj(p,m)).length)
  return '<section class="matrix"><h3>花期证据对照</h3><div class="matrixScroll"><div class="mo">'+
   row('按月查看','<div class="strip">'+months.map(m=>'<button data-cmonth="'+m+'" aria-pressed="'+(m===s.month)+'">'+m+'月</button>').join('')+'</div>')+
   items.map(p=>row(h(p.cn),strip(p))).join('')+
   row('本地有记录','<div class="strip totals">'+counts.map(n=>'<b>'+n+'</b>').join('')+'</div>')+'</div></div>'+
   legend(items)+'<p class="fine">按材料计数，仅计北京多年平均始花日或单日见花所在月，零表示未收录。</p></section>'
 }
 let diff=false
 function table(list){
  const showDiff=diff&&list.length>1
  const sections=[
   ['分类和识别',{'level':'身份','latin':'拉丁名','family_cn':'科','genus_cn':'属','life':'生活型','vegetative':'茎叶','reproductive':'繁殖结构'}],
   ['生态与观赏',{'ecology':'生态核查','light':'光照','moisture':'水分','care.texture':'土壤','traits.bj':'北京花期证据','traits.other':'外地参考','traits.flower':'花色','traits.height':'株高 cm','traits.width':'冠幅 cm'}],
   [s.month+' 月养护',{'gate':'审核','care.scope':'适用范围','m.trigger':'触发条件','m.inspection':'巡查','m.focus':'专项','m.action':'操作','m.stop':'停止条件','m.follow':'跟进','care.caution':'注意','care.winter':'越冬'}]
  ]
  let body=''
  for(const [title,cols] of sections){
    let content=''
    for(const [key,label] of Object.entries(cols)){
     const values=list.map(p=>{
      const [k,f]=key.split('.');return (f?(k==='m'?p.months[s.month-1]:p[k])[f]:p[k])||'—'})
     if(showDiff&&new Set(values).size===1)continue
     content+='<tr><th scope="row">'+label+'</th>'+values.map(v=>'<td>'+h(v)+'</td>').join('')+'</tr>'
    }
    if(content)body+='<tr class="group"><th colspan="'+(list.length+1)+'">'+title+'</th></tr>'+content
  }
  return '<div class="comparisonTable"><table><thead><tr><th>对比指标</th>'+list.map(p=>'<th scope="col">'+h(p.cn)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>'
 }
 function comparison(){
  const list=chosen.map(m=>F.byId.get(m))
  main.innerHTML='<section class="section comparehead"><div class="eng">PLANT COMPARISON</div><h1>植物对比</h1><p>最多选择 3 项。点卡片查看原始依据，横线表示该项未列。　<a class="ref" href="#atlas">返回图鉴</a></p>'+
   (list.length<3?'<label>添加植物　<select id="addPlant"><option value="">选择植物</option>'+F.plants.filter(p=>!chosen.includes(p.mid)).sort((a,b)=>a.cn.localeCompare(b.cn,"zh-CN")).map(p=>'<option value="'+p.mid+'">'+h(p.cn)+'</option>').join('')+'</select></label>':'')+'</section>'+
   '<div class="comparisons">'+list.map(p=>card(p)).join('')+'</div>'+
   (list.length?matrix(list)+'<div class="tablebar"><h3>性状与养护</h3>'+(list.length>1?'<label><input type="checkbox" id="diff" '+(diff?'checked':'')+'> 仅显示不同项</label>':'')+'</div>'+table(list):'<p class="empty">在这里选择植物，或点击图鉴卡片上的 ＋。</p>')
  if($('#diff'))$('#diff').onchange=e=>{diff=e.target.checked;comparison()}
  if($('#addPlant'))$('#addPlant').onchange=e=>{if(e.target.value)saveCompare([...chosen,e.target.value])}
 }
 return {filterUI,match,identity,observations,eco,timeline,care,comparison,task,monthSummary}
})()
