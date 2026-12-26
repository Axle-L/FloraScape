// 数据层不读取旧版网页对象和浏览器存储。
const Flora = (data => {
  const plants=data.plants, byId=new Map(plants.map(p=>[p.mid,p]))
  const norm=s=>String(s||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
  const terms=new Map(Object.entries(data.terms).map(([k,v])=>[norm(k),v]))
  const versions=Object.keys(data.routes)
  function resolve(input,v=''){
    const id=norm(input).toUpperCase()
    if(!v && byId.has(id))return byId.get(id)
    if(v&&!versions.includes(v))return null
    const keys=(v?[v]:versions).map(x=>data.routes[x][id])
    return keys[0]&&keys.every(x=>x===keys[0])?byId.get(keys[0]):null
  }
  const fields=new Map(plants.map(p=>[p.mid,[p.cn,p.latin,p.scientific,p.alias,...p.names,p.family_cn,p.genus_cn,p.family,p.genus,p.mid,...p.hints,p.vegetative,p.reproductive,p.ecology,p.light,p.moisture,p.life].map(norm).filter(Boolean)]))
  function search(s){
    let q=norm(s)
    if(!q)return {items:plants}
    const term=terms.get(q)
    if(term)return {items:[byId.get(term)],reason:'指定名称'}
    const m=q.match(/^(?:v?(1\.5\.[01])[\s/:]+)?((?:[hst]\d+|fs\d+|fm-[\w-]+))$/)
    if(m){
      const p=resolve(m[2],m[1]),known=versions.some(v=>resolve(m[2],v))
      return {items:p?[p]:[],reason:p?(m[1]?'v'+m[1]+' 旧编号':'编号匹配'):known&&!m[1]?'请选择旧编号的来源版本':'编号未匹配',legacy:!p}
    }
    const score=p=>{
      if(norm(p.cn)===q)return 0
      if([p.latin,p.scientific].map(norm).includes(q))return p.level==='种级'||p.level==='仅按学名'?1:2
      if(p.names.map(norm).includes(q)||norm(p.alias)===q)return 3
      const list=fields.get(p.mid)
      if(list.includes(q))return 4
      if(list.some(x=>x.startsWith(q)))return 5
      if(q.split(' ').every(w=>list.some(x=>x.includes(w))))return 6
      return 7
    }
    const hits=plants.map(p=>[p,score(p)]).filter(([,n])=>n<7).sort((a,b)=>a[1]-b[1])
    return {items:hits.map(([p])=>p),reason:hits.some(([p])=>p.hints.map(norm).includes(q))?'含消歧线索，请核对学名与身份':'',hint:q}
  }
  const live=p=>p.images
  const bj=(p,m)=>p.bloom&&!!p.bloom[m-1].event
  const meaning={'京':'北京日期证据','同':'北京多源一致','异':'北京部分来源支持','参':'英爱参考','·':'资料未列','待':'资料待补','类':'类群不外推','裸':'裸子植物','竹':'竹类单列','无':'孢子植物'}
  if(byId.size!==310||terms.size!==0||[...terms.values()].some(m=>!byId.has(m)))throw Error('资料索引不完整')
  return {plants,byId,terms,resolve,versions,search,live,bj,meaning,sources:data.sources,norm}
})(window.FS_DATA)
