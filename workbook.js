'use strict'
// Minimal OOXML writer. No formulas, links, scripts or external services.
const Workbook=(()=>{
 const enc=new TextEncoder(),crcTable=Array.from({length:256},(_,i)=>{
  let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0
 })
 function zip(parts){
  const arr=[],central=[]
  let pos=0
  const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
  for(const [path,xml] of Object.entries(parts)){
   const b=enc.encode(xml),name=enc.encode(path)
   let crc=0xffffffff
   for(const v of b)crc=(crc>>>8)^crcTable[(crc^v)&255]
   const hdr=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(b.length),...u32(b.length),...u16(name.length),0,0]
   const local=new Uint8Array([80,75,3,4,...hdr,...name])
   arr.push(local,b)
   central.push(new Uint8Array([80,75,1,2,20,0,...hdr,...new Array(10).fill(0),...u32(pos),...name]))
   pos+=local.length+b.length
  }
  const n=central.length,size=central.reduce((a,c)=>a+c.length,0)
  return new Blob([...arr,...central,new Uint8Array([80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(size),...u32(pos),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
 }
 function make(d){
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const base='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const rel=list=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+list.map(([type,file],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+base+'/'+type+'" Target="'+file+'"/>').join('')+'</Relationships>'
  const files={}
  const sheets=['flower','list']
  const types={workbook:'sheet.main',styles:'styles','worksheets/sheet1':'worksheet','worksheets/sheet2':'worksheet'}
  files['[Content_Types].xml']='<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+Object.entries(types).map(([name,type])=>'<Override PartName="/xl/'+name+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+type+'+xml"/>').join('')+'</Types>'
  files['_rels/.rels']=rel([['officeDocument','xl/workbook.xml']])
  files['xl/_rels/workbook.xml.rels']=rel([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']])
  files['xl/workbook.xml']='<workbook xmlns="'+ns+'" xmlns:r="'+base+'"><sheets><sheet name="花期表" sheetId="1" r:id="rId1"/><sheet name="苗木表" sheetId="2" r:id="rId2"/></sheets></workbook>'
  files['xl/styles.xml']='<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Microsoft YaHei"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Microsoft YaHei"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+['204F3D','DDEDD5','FBE8CC','DFEAF5'].map(rgb=>'<fill><patternFill patternType="solid"><fgColor rgb="FF'+rgb+'"/><bgColor indexed="64"/></patternFill></fill>').join('')+'</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">'+[0,2,3,4,5].map((f,i)=>'<xf numFmtId="0" fontId="'+(i===1?1:0)+'" fillId="'+f+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="'+(i?'center':'left')+'" wrapText="1"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  sheets.forEach((key,i)=>{
   const rows=Deliver.table(d,key),widths=i?[10,25,20,20,38,10,17,17,17,13,14,17,21,15,14,12,41,41,55,26,14]:[25,21,16,10,...Array(12).fill(7),40,40,12,30,58]
   const cell=(r,c)=>String.fromCharCode(65+c)+(r+1)
   const data=rows.map((row,r)=>'<row r="'+(r+1)+'" ht="'+(r?90:34)+'" customHeight="1">'+row.map((v,j)=>{
    const style=!r?1:!i&&j>=4&&j<=15?({京:2,同:2,异:3,参:4}[v[0]]||0):0
    return '<c r="'+cell(r,j)+'" s="'+style+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+Plan.esc(v)+'</t></is>')+'</c>'
   }).join('')+'</row>').join('')
   files['xl/worksheets/sheet'+(i+1)+'.xml']='<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((v,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+v+'" customWidth="1"/>').join('')+'</cols><sheetData>'+data+'</sheetData><autoFilter ref="A1:'+cell(rows.length-1,rows[0].length-1)+'"/></worksheet>'
  })
  return zip(files)
 }
 return {make}
})()
