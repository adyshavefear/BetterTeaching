// The browser uses DOMParser. The Node tests use the standard Python XML parser.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {excelRows,workbook} from '../web/excel.mjs'
const xml=input=>{
  const tree=JSON.parse(execFileSync('python3',['-c',`
import sys,json,xml.etree.ElementTree as ET
def convert(e):
 return [e.tag.split('}')[-1],e.attrib,e.text or '',list(map(convert,e))]
print(json.dumps(convert(ET.fromstring(sys.stdin.buffer.read()))))
`],{input}))
  function node([tag,attrs,text,children]){
    const kids=children.map(node)
    return {tag,textContent:text,getAttribute:k=>attrs[k]??null,getAttributeNS:(s,k)=>attrs['{'+s+'}'+k]??null,
      getElementsByTagNameNS:(ns,k)=>kids.flatMap(n=>[...(n.tag===k?[n]:[]),...n.getElementsByTagNameNS(ns,k)])}
  }
  return node(tree)
}
const students=[{name:'Ana & José',grades:[0,8.5,null,10]},{name:'=B1',grades:[null,null,null,null]}]
const bytes=new Uint8Array(await workbook(students).arrayBuffer())
assert.deepEqual(await excelRows(bytes,xml),students)
const python=execFileSync('python3',['-c',`
from zipfile import ZipFile, ZIP_DEFLATED
import sys,io
src=ZipFile(io.BytesIO(sys.stdin.buffer.read()))
out=io.BytesIO()
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for n in src.namelist():
  data=src.read(n)
  if n.endswith('sheet1.xml'):
   data=data.replace(b't="inlineStr"><is><t>Ana &amp; Jos'+bytes.fromhex('c3a9')+b'</t></is>',b't="s"><v>0</v>')
  z.writestr(n,data)
 z.writestr('xl/sharedStrings.xml','<sst><si><t>Ana &amp; José</t></si></sst>')
sys.stdout.buffer.write(out.getvalue())
`],{input:bytes})
assert.deepEqual(await excelRows(python,xml),students)
await assert.rejects(excelRows(bytes.slice(0,100),xml))
await assert.rejects(excelRows(bytes,s=>xml(s.replace('<v>0</v>','<f>1+1</f>'))),/Fórmula/)
await assert.rejects(excelRows(bytes,s=>xml(s.replace('>B1<','>B3<'))),/ordem/)
await assert.rejects(excelRows(bytes,s=>xml(s.replace('<v>0</v>','<v>12</v>'))),/B2/)
console.log('OK: XLSX armazenado, compactado, textos compartilhados, fórmulas, colunas e limites')
