const $=id=>document.getElementById(id)
const book=$('book'), grid=$('grid'), ctx=grid.getContext('2d')
const names=['Marina Costa','Lucas Reis','Ana Lima','Bruno Dias','Lia Alves']
const values=[['8,5','9,0','7,5'],['9,0','7,5','8,5'],['7,5','8,5','9,0'],['10','9,0',''],['8,5','10','7,5']]
const pen=book.getContext('2d')
pen.fillStyle='white'; pen.fillRect(0,0,800,380)
pen.font='italic 44px Georgia'; pen.fillStyle='#21476c'; pen.strokeStyle='#b4cddd'
names.forEach((name,i)=>{
  pen.strokeRect(0,i*76,800,76)
  pen.fillText(name,16,i*76+54)
  values[i].forEach((grade,j)=>pen.fillText(grade,420+j*136,i*76+54))
})
let turma,source,box,first,lines=[],demo=false
function status(msg){$('status').textContent=msg}
let generation=0
const edges=[0,1,2,3].map(i=>$('edge'+i))
function discardImage(){
  source?.close?.()
  source=null; first=null; box=null; lines=[]
  grid.width=1; grid.height=1
  $('list').replaceChildren()
  $('setup').hidden=$('review').hidden=true
  $('count').textContent=''
}
function clearSession(){
  generation++
  discardImage()
  turma=null; demo=false
  $('manual').hidden=$('photoLabel').hidden=true
  $('roster').value=$('photo').value=''
  $('rows').value='';$('start').value=1
  status('Sessão local limpa. Arquivos no dispositivo e registros do portal não foram apagados.')
  $('mesa').focus()
}
document.querySelectorAll('.clear').forEach(button=>button.onclick=()=>{
  if(!turma||confirm('Descartar a turma, a foto e as notas desta sessão?')) clearSession()
})
function openPolicy(){
  const section=document.getElementById(location.hash.slice(1))
  if(section?.matches('#legal details')){
    section.open=true
    section.querySelector('summary').focus()
  }
}
window.addEventListener('hashchange',openPolicy)
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
  if(a.hash===location.hash)openPolicy()
}))
openPolicy()
function loadClass(data,example=false){
  const a=data.alunos
  if(!Array.isArray(a)||!a.length||a.length>150||!a.every(x=>typeof x.id_aluno==='string'&&x.id_aluno&&typeof x.nome_oficial==='string'&&x.nome_oficial)||new Set(a.map(x=>x.id_aluno)).size!==a.length||![1,2,3,4].includes(data.bimestre)) throw Error('Arquivo de turma inválido.')
  if(typeof data.turma!=='string'||data.turma.length>500||a.some(x=>x.id_aluno.length>512||x.nome_oficial.length>512))throw Error()
  generation++
  discardImage()
  turma={turma:data.turma,bimestre:data.bimestre,alunos:a.map(({id_aluno,nome_oficial})=>({id_aluno,nome_oficial}))}
  demo=example
  $('manual').hidden=false
  $('setup').hidden=$('review').hidden=true
  $('photoLabel').hidden=example
  $('start').value=1
  $('rows').value=Math.min(100,a.length)
  status((demo?'Exemplo fictício':'Turma carregada')+' · '+a.length+' alunos · '+data.bimestre+'º bimestre')
}
function loadImage(img){
  discardImage()
  const scale=Math.min(1,2600/Math.max(img.width,img.height))
  grid.width=img.width*scale; grid.height=img.height*scale
  source=img
  $('review').hidden=true; $('setup').hidden=false
  reset(); $("setup").focus()
}
$('demo').onclick=()=>{
  if(turma&&!confirm('Substituir a sessão atual pelo exemplo?'))return
  loadClass({turma:'8º A',bimestre:2,alunos:names.map((nome_oficial,i)=>({id_aluno:String(i),nome_oficial}))},true)
  loadImage(book)
}
for(const id of ['roster','photo']) $(id).onchange=async e=>{
  const file=e.target.files[0]; e.target.value=''
  if(!file||lines.length&&!confirm('Trocar o arquivo e descartar esta revisão?'))return
  const token=++generation
  try{
    if(id==='roster'){
      if($('roster').dataset.authorized!=='yes')throw Error()
      if(file.size>2000000) throw Error()
      const data=JSON.parse(await file.text())
      if(token!==generation)return
      loadClass(data)
      $('photo').focus()
    }else{
      if(!turma||file.size>15000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error()
      const img=await createImageBitmap(file)
      if(token!==generation){img.close();return}
      loadImage(img)
    }
  }catch{alert('Não foi possível abrir o arquivo. Use JSON com até 150 alunos e 2 MB ou foto JPEG, PNG ou WebP de até 15 MB.')}
}
function syncEdges(){
  const [x,y,w,h]=box
  const ratios=[x/grid.width,y/grid.height,(x+w)/grid.width,(y+h)/grid.height]
  edges.forEach((e,i)=>e.value=(ratios[i]*100).toFixed(1))
}
for(const edge of edges)edge.onchange=()=>{
  const [l,t,r,b]=edges.map(e=>e.valueAsNumber/100)
  if(edges.some(e=>!e.value||!e.validity.valid)||l>=r||t>=b){
    syncEdges();alert('Use limites de 0 a 100. A direita e a base devem ser maiores que a esquerda e o topo.');return
  }
  first=null;box=[l*grid.width,t*grid.height,(r-l)*grid.width,(b-t)*grid.height];syncEdges();draw()
}
function reset(){first=null;box=[0,0,grid.width,grid.height];syncEdges();draw()}
$('reset').onclick=reset
function geometry(){
  const [x,y,w,h]=box,n=Number($('rows').value),left=w*Number($('split').value)/100
  return {x,y,w,h,n,left,cw:(w-left)/3,rh:h/n}
}
function draw(){
  ctx.drawImage(source,0,0,grid.width,grid.height)
  const {x,y,w,h,n,left,cw,rh}=geometry()
  ctx.strokeStyle='#008959';ctx.lineWidth=grid.width/500
  ctx.strokeRect(x,y,w,h)
  if(n<=100)for(let i=1;i<n;i++)ctx.strokeRect(x,y+i*rh,w,0)
  for(let i=0;i<3;i++)ctx.strokeRect(x+left+i*cw,y,0,h)
  if(first){ctx.fillStyle='#e54225';ctx.fillRect(first[0]-5,first[1]-5,10,10)}
}
grid.onclick=e=>{
  const r=grid.getBoundingClientRect(),x=(e.clientX-r.left)*grid.width/r.width,y=(e.clientY-r.top)*grid.height/r.height
  if(!first) first=[x,y]
  else{
    if(x>first[0]&&y>first[1])box=[...first,x-first[0],y-first[1]]
    first=null;syncEdges()
  }
  draw()
}
for(const id of ['rows','split']) $(id).oninput=draw
function update(){
  generation++
  const examples=[]
  for(const l of lines) if(l.check.checked) for(const c of l.cells){
    const value=parseGrade(c.input.value)
    if(value!==null&&c.mask&&!c.auto)examples.push({mask:c.mask,value})
  }
  for(const l of lines) if(!l.check.checked) for(const c of l.cells){
    if(c.edited)continue
    const val=suggest(c.mask,examples)
    c.auto=val!==null
    c.input.classList.toggle('suggest',c.auto)
    c.mark.textContent=c.auto?'*':''
    c.input.setAttribute('aria-label',c.name+(c.auto?', sugestão para revisar':''))
    c.input.value=c.auto?String(val).replace('.',','):''
  }
  const count=lines.filter(l=>l.check.checked).length
  $('count').textContent=count+' de '+lines.length+' linhas conferidas'
  $('save').disabled=count!==lines.length
}
$('manual').onclick=()=>{if(lines.length&&!confirm('Descartar a revisão atual e iniciar a digitação?'))return;generation++;discardImage();buildRows(true)}
$('read').onclick=()=>buildRows(false)
function buildRows(manual){
  $('back').hidden=manual
  const {x,y,w,n,left,cw,rh}=manual?{n:turma.alunos.length}:geometry(),offset=manual?0:Number($('start').value)-1
  if(first||!Number.isInteger(n)||n<1||n>(manual?150:100)||!Number.isInteger(offset)||offset<0||offset+n>turma.alunos.length||rh<16||cw<14)return alert('Confira os dois cantos, a resolução, as linhas e o aluno inicial.')
  $('list').replaceChildren();lines=[]
  for(let i=0;i<n;i++){
    const row=document.createElement('div');row.className='row'
    row.innerHTML='<canvas></canvas><select aria-label="Aluno"></select><label><input type="checkbox"> Conferi</label>'
    const [crop,select,label]=row.children,check=label.firstChild
    const line='Linha '+(i+1)
    select.setAttribute('aria-label',line+', aluno')
    check.setAttribute('aria-label',line+', conferi')
    crop.setAttribute('role','img')
    crop.setAttribute('aria-label',line+' da foto original para comparação visual')
    crop.hidden=manual
    let g
    if(!manual){
    crop.width=w;crop.height=rh
    g=crop.getContext('2d')
    g.drawImage(source,x*source.width/grid.width,(y+i*rh)*source.height/grid.height,w*source.width/grid.width,rh*source.height/grid.height,0,0,w,rh)
    }
    turma.alunos.forEach((a,j)=>select.add(new Option((j+1)+' · '+a.nome_oficial,j)))
    select.value=offset+i
    select.onchange=()=>{check.checked=false;update()}
    const cells=[]
    for(let j=0;j<3;j++){
      const input=document.createElement('input')
      input.placeholder='N'+(j+1);input.inputMode='decimal';input.className='grade'
      const mark=document.createElement('span')
      mark.className='auto'
      const name=line+', nota '+(j+1)
      input.setAttribute('aria-label',name)
      input.autocomplete='off'
      const cell={input,mark,name,mask:manual?null:mask(g.getImageData(left+j*cw,0,cw,crop.height))}
      input.oninput=()=>{mark.textContent='';input.setAttribute('aria-label',name);cell.edited=true;cell.auto=false;input.classList.remove('suggest');check.checked=false;update()}
      cells.push(cell);const wrap=document.createElement("label");wrap.append(input,mark);row.insertBefore(wrap,label)
    }
    check.onchange=()=>{
      try{cells.forEach(c=>parseGrade(c.input.value))}
      catch(err){check.checked=false;alert(err.message)}
      update()
    }
    lines.push({select,cells,check});$('list').append(row)
  }
  $('setup').hidden=true;$('review').hidden=false;update();$('review').focus()
}
$('back').onclick=()=>{if(!confirm('Refazer o recorte descarta as notas desta revisão. Continuar?'))return;$('setup').hidden=false;$('review').hidden=true;$('setup').focus()}
$('save').onclick=async ()=>{
  if(!lines.length||lines.some(l=>!l.check.checked))return
  const token=generation
  if(!demo){
    try{
      const result=await fetch('/verificar'+location.search,{cache:'no-store',redirect:'error'})
      if(!result.ok||await result.text()!=='ok')throw Error()
    }catch{return alert('Não foi possível validar o acesso. Confira a sessão e a assinatura.')}
    if(token!==generation)return
  }
  const alunos=lines.map(l=>{
    const a={...turma.alunos[l.select.value]}
    l.cells.forEach((c,i)=>a['nota'+(i+1)]=parseGrade(c.input.value))
    return a
  })
  if(new Set(alunos.map(a=>a.id_aluno)).size!==alunos.length)return alert('Há alunos repetidos. Corrija a chamada.')
  if(!alunos.some(a=>[a.nota1,a.nota2,a.nota3].some(n=>n!==null)))return alert('Informe pelo menos uma nota.')
  if(!crypto.subtle)return alert('Use uma conexão HTTPS para exportar.')
  const notas=alunos.flatMap((a,i)=>[a.nota1,a.nota2,a.nota3].every(v=>v===null)?[]:[[Number(lines[i].select.value),a.nota1,a.nota2,a.nota3]])
  const bytes=new TextEncoder().encode(JSON.stringify([turma.turma,turma.bimestre,turma.alunos.map(a=>[a.id_aluno,a.nome_oficial])]))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  if(token!==generation)return
  const origemHash=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')

  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({origemHash,notas})],{type:'application/json'}))
  a.download=demo?'exemplo.json':'notas.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

names.forEach((name,i)=>{
  const row=document.createElement('label')
  row.className='sampleRow'
  row.innerHTML='<b>'+name+'</b>'+values[i].map(n=>'<span>'+(n||'–')+'</span>').join('')+'<input type="checkbox" aria-label="Conferi '+name+'">'
  row.lastChild.checked=i<2
  row.lastChild.onchange=()=>{
    const count=$('sample').querySelectorAll(':checked').length
    $('total').textContent=count===5?'Tudo conferido':count+' de 5'
  }
  $('sample').append(row)
})

if($('roster').dataset.authorized==='yes'){
  const box=document.createElement('details')
  box.innerHTML='<summary>Trazer notas do painel por Excel ou CSV</summary><p>Primeiro abra a chamada JSON do portal. Escolha o campo de destino conforme a regra da escola. A planilha contém uma nota por bimestre. Só importe se essa nota corresponder ao campo escolhido.</p><label>Campo no portal <select id="destination"><option value="">Escolha o campo</option><option value="1">Nota 1</option><option value="2">Nota 2</option><option value="3">Nota 3</option></select></label> <label>Notas do painel <input id="panelFile" type="file" accept=".csv,.xlsx"></label>'
  $('status').after(box)
  $('panelFile').onchange=async e=>{
    const file=e.target.files[0],dest=Number($('destination').value),token=++generation
    e.target.value=''
    if(!file)return
    if(!turma||demo||!dest)return alert('Abra uma chamada do portal e selecione o campo de destino.')
    try{
      if(file.size>2000000)throw Error('Use Excel ou CSV de até 2 MB.')
      const {parseList,alignTerm}=await import('./tools.mjs')
      const rows=file.name.toLowerCase().endsWith('.xlsx')
        ?await (await import('./excel.mjs')).excelRows(new Uint8Array(await file.arrayBuffer()))
        :parseList(await file.text())
      if(token!==generation||Number($('destination').value)!==dest)return
      const marks=alignTerm(rows,turma.alunos,turma.bimestre)
      if(!confirm('Substituir a revisão atual por '+marks.filter(x=>x!==null).length+' notas do '+turma.bimestre+'º bimestre no campo Nota '+dest+'?'))return
      generation++;discardImage();buildRows(true)
      lines.forEach((l,i)=>{
        const cell=l.cells[dest-1]
        cell.edited=true
        cell.input.value=String(marks[i]??'').replace('.',',')
      })
      status('Confira os valores do '+turma.bimestre+'º bimestre · Nota '+dest+'.')
      update()
    }catch(err){alert(err.message)}
  }
}
