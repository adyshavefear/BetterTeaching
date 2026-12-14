// Subset of OOXML for a single, flat grade sheet. All processing stays local.
import {grade} from './tools.mjs'
const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true})
const invalid=()=>{throw Error('Arquivo Excel inválido ou incompatível. Use o modelo .xlsx sem senha.')}
function crc(data){
  let n=-1
  for(const b of data){
    n^=b
    for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0)
  }
  return (n^-1)>>>0
}
function archive(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const word=i=>view.getUint16(i,true),long=i=>view.getUint32(i,true)
  let end=bytes.length-22
  while(end>=0&&end>=bytes.length-65557&&long(end)!==0x06054b50)end--
  if(end<0||end<bytes.length-65557||word(end+10)>512||word(end+4))invalid()
  const entries=new Map()
  let p=long(end+16)
  for(let i=0;i<word(end+10);i++){
    if(p+46>end||long(p)!==0x02014b50||word(p+8)&1)invalid()
    const name=decoder.decode(bytes.subarray(p+46,p+46+word(p+28)))
    if(entries.has(name))invalid()
    entries.set(name,{method:word(p+10),checksum:long(p+16),size:long(p+24),packed:long(p+20),offset:long(p+42)})
    p+=46+word(p+28)+word(p+30)+word(p+32)
  }
  let budget=8000000
  return async name=>{
    const entry=entries.get(name)
    if(!entry&&name==='xl/sharedStrings.xml')return null
    if(!entry)invalid()
    const {method,checksum,size,packed,offset}=entry
    if(size>budget||offset+30>end||long(offset)!==0x04034b50||![0,8].includes(method))invalid()
    budget-=size
    const start=offset+30+word(offset+26)+word(offset+28)
    if(start+packed>end)invalid()
    let raw=bytes.subarray(start,start+packed)
    if(method===8){
      const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      raw=new Uint8Array(size)
      let cursor=0
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        if(cursor+value.length>size){await reader.cancel();invalid()}
        raw.set(value,cursor);cursor+=value.length
      }
      if(cursor!==size)invalid()
    }
    if(raw.length!==size||crc(raw)!==checksum)invalid()
    const xml=decoder.decode(raw)
    if(/<!DOCTYPE|<!ENTITY/i.test(xml))invalid()
    return xml
  }
}
function parseXML(xml){
  const doc=new DOMParser().parseFromString(xml,'application/xml')
  if(doc.getElementsByTagName('parsererror').length)invalid()
  return doc
}
const elements=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name))
const attr=(node,k)=>node.getAttribute(k)
const text=node=>elements(node,'t').map(n=>n.textContent).join('').trim()
export async function excelRows(bytes,parse=parseXML){
  if(bytes.length>2000000||bytes.length<22)invalid()
  const read=archive(bytes)
  const sheets=elements(parse(await read('xl/workbook.xml')),'sheet')
  if(sheets.length!==1||!['visible',null].includes(attr(sheets[0],'state')))throw Error('Mantenha apenas uma aba visível no arquivo.')
  const id=sheets[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')
  const rel=elements(parse(await read('xl/_rels/workbook.xml.rels')),'Relationship').find(r=>attr(r,'Id')===id)
  if(!rel||attr(rel,'TargetMode')==='External')invalid()
  const path=attr(rel,'Target').replace(/^\/?xl\//,'')
  if(!/^worksheets\/[\w.-]+\.xml$/.test(path))invalid()
  const shared=await read('xl/sharedStrings.xml')
  const strings=shared?elements(parse(shared),'si').map(text):[]
  const sheet=parse(await read('xl/'+path))
  if(elements(sheet,'mergeCell').length)throw Error('Desfaça as células mescladas.')
  const rows=new Map()
  for(const row of elements(sheet,'row')){
    const n=Number(attr(row,'r'))
    if(!Number.isSafeInteger(n)||n<1||rows.has(n))invalid()
    const values=Array(5).fill(''),seen=new Set()
    for(const c of elements(row,'c')){
      const ref=attr(c,'r')||''
      if(elements(c,'f').length)throw Error('Fórmula em '+ref+'. Cole apenas valores.')
      const type=attr(c,'t')||'n'
      let value=type==='inlineStr'?text(c):elements(c,'v')[0]?.textContent.trim()||''
      if(!value)continue
      if(type==='s'){
        if(!/^\d+$/.test(value)||strings[value]===undefined)invalid()
        value=strings[value]
      }else if(!['n','inlineStr','str'].includes(type))throw Error('Tipo incompatível em '+ref+'.')
      if(!value)continue
      if(!/^[A-E]\d+$/.test(ref)||Number(ref.slice(1))!==n||seen.has(ref))throw Error('Confira as colunas A até E e a posição das células.')
      seen.add(ref)
      values[ref.charCodeAt(0)-65]=value
    }
    if(!seen.size)continue
    if(['true','1'].includes(attr(row,'hidden')))throw Error('Reexiba as linhas ocultas antes de importar.')
    rows.set(n,values)
  }
  if(rows.get(1)?.map(x=>x.toUpperCase()).join(';')!=='NOME;B1;B2;B3;B4')throw Error('Use a primeira linha com Nome, B1, B2, B3 e B4 nessa ordem.')
  rows.delete(1)
  if(!rows.size||rows.size>150)throw Error('Inclua de 1 a 150 alunos.')
  return [...rows].sort(([a],[b])=>a-b).map(([n,[name,...notes]])=>{
    if(!name||name.length>100||/[\r\n]/.test(name))throw Error('Confira o nome na linha '+n+'.')
    const grades=notes.map((v,i)=>{
      try{return grade(v)}catch{throw Error('Nota inválida em '+String.fromCharCode(66+i)+n+'. Use 0 a 10 com até uma casa decimal.')}
    })
    return {name,grades}
  })
}
// Store uncompressed entries for a small workbook with inline strings and numeric grades.
function zip(files){
  const local=[],directory=[]
  let offset=0,size=0
  for(const [path,xml] of Object.entries(files)){
    const name=encoder.encode(path),data=encoder.encode(xml),header=new Uint8Array(30+name.length)
    const v=new DataView(header.buffer)
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true)
    v.setUint32(14,crc(data),true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true)
    header.set(name,30);local.push(header,data)
    const entry=new Uint8Array(46+name.length),e=new DataView(entry.buffer)
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);entry.set(header.slice(4,30),6)
    e.setUint32(42,offset,true);entry.set(name,46);directory.push(entry)
    offset+=header.length+data.length;size+=entry.length
  }
  const end=new Uint8Array(22),v=new DataView(end.buffer)
  v.setUint32(0,0x06054b50,true);v.setUint16(8,directory.length,true);v.setUint16(10,directory.length,true)
  v.setUint32(12,size,true);v.setUint32(16,offset,true)
  return new Blob([...local,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
export function workbook(students){
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const r='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const rel=(type,path)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+r+'/'+type+'" Target="'+path+'"/></Relationships>'
  const rows=[['Nome','B1','B2','B3','B4'],...students.map(s=>[s.name,...s.grades])]
  const body=rows.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((x,j)=>{
    if(x===null)return ''
    const tag='<c r="'+String.fromCharCode(65+j)+(i+1)+'"'
    if(typeof x==='number')return tag+'><v>'+x+'</v></c>'
    const clean=x.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    return tag+' t="inlineStr"><is><t>'+clean+'</t></is></c>'
  }).join('')+'</row>').join('')
  return zip({
    '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+r+'"><sheets><sheet name="Notas" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><cols><col min="1" max="1" width="38" customWidth="1"/></cols><sheetData>'+body+'</sheetData></worksheet>'
  })
}
