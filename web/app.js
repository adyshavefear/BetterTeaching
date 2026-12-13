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
function loadClass(data,example=false){
  const a=data.alunos
  if(!Array.isArray(a)||!a.length||a.length>1000||!a.every(x=>typeof x.id_aluno==='string'&&x.id_aluno&&typeof x.nome_oficial==='string'&&x.nome_oficial)||new Set(a.map(x=>x.id_aluno)).size!==a.length||![1,2,3,4].includes(data.bimestre)) throw Error('Arquivo de turma inválido.')
  turma=data; demo=example
  $('setup').hidden=$('review').hidden=true
  $('photoLabel').hidden=example
  $('start').value=1
  $('rows').value=Math.min(100,a.length)
  status((demo?'Exemplo fictício':'Turma carregada')+' · '+a.length+' alunos · '+data.bimestre+'º bimestre')
}
function loadImage(img){
  const scale=Math.min(1,2600/Math.max(img.width,img.height))
  grid.width=img.width*scale; grid.height=img.height*scale
  source=img
  $('review').hidden=true; $('setup').hidden=false
  reset()
}
$('demo').onclick=()=>{
  loadClass({turma:'8º A',bimestre:2,alunos:names.map((nome_oficial,i)=>({id_aluno:String(i),nome_oficial}))},true)
  loadImage(book); $('mesa').scrollIntoView()
}
for(const id of ['roster','photo']) $(id).onchange=async e=>{
  const file=e.target.files[0]; e.target.value=''
  if(!file)return
  try{
    if(id==='roster') loadClass(JSON.parse(await file.text()))
    else loadImage(await createImageBitmap(file))
  }catch{alert('Não foi possível abrir o arquivo. Verifique o formato e tente novamente.')}
}
function reset(){first=null;box=[0,0,grid.width,grid.height];draw()}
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
    first=null
  }
  draw()
}
for(const id of ['rows','split']) $(id).oninput=draw
function update(){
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
    c.input.value=c.auto?String(val).replace('.',','):''
  }
  const count=lines.filter(l=>l.check.checked).length
  $('count').textContent=count+' de '+lines.length+' linhas conferidas'
  $('save').disabled=count!==lines.length
}
$('read').onclick=()=>{
  const {x,y,w,n,left,cw,rh}=geometry(),offset=Number($('start').value)-1
  if(first||!Number.isInteger(n)||n<1||n>100||!Number.isInteger(offset)||offset<0||offset+n>turma.alunos.length||rh<16||cw<14)return alert('Confira os dois cantos, a resolução, as linhas e o aluno inicial.')
  $('list').replaceChildren();lines=[]
  for(let i=0;i<n;i++){
    const row=document.createElement('div');row.className='row'
    row.innerHTML='<canvas></canvas><select aria-label="Aluno"></select><label><input type="checkbox"> Conferi</label>'
    const [crop,select,label]=row.children,check=label.firstChild
    crop.width=w;crop.height=rh
    const g=crop.getContext('2d')
    g.drawImage(source,x*source.width/grid.width,(y+i*rh)*source.height/grid.height,w*source.width/grid.width,rh*source.height/grid.height,0,0,w,rh)
    turma.alunos.forEach((a,j)=>select.add(new Option((j+1)+' · '+a.nome_oficial,j)))
    select.value=offset+i
    select.onchange=()=>{check.checked=false;update()}
    const cells=[]
    for(let j=0;j<3;j++){
      const input=document.createElement('input')
      input.placeholder='N'+(j+1);input.inputMode='decimal';input.className='grade'
      const cell={input,mask:mask(g.getImageData(left+j*cw,0,cw,crop.height))}
      input.oninput=()=>{cell.edited=true;cell.auto=false;input.classList.remove('suggest');check.checked=false;update()}
      cells.push(cell);row.insertBefore(input,label)
    }
    check.onchange=()=>{
      try{cells.forEach(c=>parseGrade(c.input.value))}
      catch(err){check.checked=false;alert(err.message)}
      update()
    }
    lines.push({select,cells,check});$('list').append(row)
  }
  $('setup').hidden=true;$('review').hidden=false;update();$('review').scrollIntoView()
}
$('back').onclick=()=>{$('setup').hidden=false;$('review').hidden=true}
$('save').onclick=()=>{
  const alunos=lines.map(l=>{
    const a={...turma.alunos[l.select.value]}
    l.cells.forEach((c,i)=>a['nota'+(i+1)]=parseGrade(c.input.value))
    return a
  })
  if(new Set(alunos.map(a=>a.id_aluno)).size!==alunos.length)return alert('Há alunos repetidos. Corrija a chamada.')
  if(!alunos.some(a=>[a.nota1,a.nota2,a.nota3].some(n=>n!==null)))return alert('Informe pelo menos uma nota.')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({origem:turma,alunos})],{type:'application/json'}))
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
