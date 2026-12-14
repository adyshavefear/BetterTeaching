import {studentReport,validatePanel,grade,average,needed,parseList,csv,score,bubble,scan,letters} from './tools.mjs'
import {excelRows,workbook} from './excel.mjs'
const $=id=>document.getElementById(id)
const group=document.body.dataset.class, demo=group==='demo'
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date())
const fmt=n=>n==null?'—':n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2})
const date=s=>s.split('-').reverse().join('/')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const example='Ana Lima;8;9;7;\nLucas Reis;6;5;7;\nMarina Costa;7;8;10;\nBruno Dias;5;6;5;\nLia Alves;9;9;8;'
const blank=()=>({students:[],days:{},events:[],target:7})
let state=blank(),dirty=false,revision=0,importVersion=0,vaultVersion=0,photoVersion=0
if(demo){
  $('import').closest('label').hidden=true
  $('export').hidden=$('exportX').hidden=true
  $('image').closest('label').hidden=true
  $('kind').textContent='DEMONSTRAÇÃO · DADOS FICTÍCIOS'
  $('diary').hidden=true
  $('status').textContent='Use a folha fictícia para testar a correção. Importações, fotos próprias e exportação CSV ficam disponíveis nas turmas da conta.'
  state.students=parseList(example)
  state.days[today]=['P','F','P','P','P']
  state.events=[{name:'Revisar provas da turma',due:today,done:false}]
}else $('diary').href='/diario?id='+group+'#mesa'
$('date').value=$('due').value=today
function changed(){
  dirty=true;revision++
  $('status').textContent='Alterações nesta aba. Salve uma cópia antes de sair.'
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
function empty(){return '<p>Adicione alunos em Notas e médias ou importe uma lista em Arquivos.</p>'}
function show(id){
  document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id)
  document.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-current',b.dataset.page===id?'page':'false'))
  if(id==='overview')overview()
  if(id==='grades')renderGrades()
  if(id==='attendance')attendance()
  if(id==='individual')reportOptions()
  if(id==='agenda')events()
  if(id==='exam')resetResult()
  $('workspace').focus();window.scrollTo(0,0)
}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>show(b.dataset.page))
$('theme').onclick=()=>{$('theme').textContent=document.body.classList.toggle('night')?'Modo claro':'Modo escuro'}
function percentage(a){
  const v=a.filter(Boolean)
  return v.length?Math.round(100*v.filter(x=>x==='P').length/v.length)+'%':'—'
}
function overview(){
  const rows=state.students, means=rows.map(s=>average(s.grades))
  const low=rows.filter((s,i)=>means[i]!=null&&means[i]<state.target)
  $('metrics').innerHTML=[['Alunos',rows.length],['Média parcial',fmt(average(means))],['Abaixo da meta',low.length],['Frequência',percentage(Object.values(state.days).flat())]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
  $('chart').innerHTML=[0,1,2,3].map(i=>{
    const v=average(rows.map(s=>s.grades[i]))
    return '<label class="bar">'+(i+1)+'º <progress max="10" value="'+(v??0)+'"></progress>'+fmt(v)+'</label>'
  }).join('')
  $('attention').innerHTML=!rows.length?empty():low.map(s=>'<p>'+esc(s.name)+' · média parcial '+fmt(average(s.grades))+'</p>').join('')||'<p>Nenhuma média lançada abaixo de '+fmt(state.target)+'.</p>'
  $('upcoming').innerHTML=state.events.filter(e=>!e.done).slice(0,4).map(e=>'<p>'+esc(date(e.due))+' · '+esc(e.name)+'</p>').join('')||'<p>Nenhum prazo pendente.</p>'
}
function summary(s){
  const m=average(s.grades),n=needed(s.grades,state.target)
  return '<td>'+fmt(m)+'</td><td>'+(n===null?(m>=state.target?'Meta atingida':'Abaixo da meta'):n>10?'Acima de 10':fmt(n))+'</td>'
}
function renderGrades(){
  $('target').value=fmt(state.target)
  $('gradeTable').innerHTML=state.students.length?'<table><thead><tr><th>Aluno</th><th>1º</th><th>2º</th><th>3º</th><th>4º</th><th>Média</th><th>Necessária</th></tr></thead><tbody>'+state.students.map((s,i)=>'<tr><th scope="row">'+(i+1)+' · '+esc(s.name)+'</th>'+s.grades.map((v,j)=>'<td><input aria-label="Linha '+(i+1)+', bimestre '+(j+1)+'" inputmode="decimal" value="'+(v===null?'':fmt(v))+'"></td>').join('')+summary(s)+'</tr>').join('')+'</tbody></table>':empty()
  $('gradeTable').querySelectorAll('input').forEach((el,k)=>{
    const s=state.students[Math.floor(k/4)],j=k%4
    el.onchange=()=>{
      try{s.grades[j]=grade(el.value);changed()
        const row=el.closest('tr')
        row.lastChild.remove();row.lastChild.remove();row.insertAdjacentHTML('beforeend',summary(s))
      }catch(e){el.value=s.grades[j]??'';alert(e.message)}
    }
  })
}
$('add').onsubmit=e=>{
  e.preventDefault()
  const name=$('newName').value.trim()
  if(!name||name.length>100||state.students.length>=150)return alert('Informe o nome. Limite de 150 alunos.')
  state.students.push({name,grades:Array(4).fill(null)})
  Object.values(state.days).forEach(row=>row.push(''))
  $('newName').value='';changed();renderGrades()
}
$('apply').onclick=()=>{
  try{const n=grade($('target').value);if(!n)throw Error('Meta deve ser positiva.');state.target=n;changed();renderGrades()}catch(e){alert(e.message)}
}
function reportOptions(){
  $('person').replaceChildren(new Option('Escolha um aluno',''),...state.students.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
  $('person').disabled=!state.students.length
  individual()
}
function individual(){
  const index=$('person').value
  const student=index===''?null:studentReport(state,Number(index))
  $('printOne').disabled=!student
  if(!student){
    $('card').innerHTML=state.students.length?'<p>Selecione uma linha para ver o boletim.</p>':empty()
    return
  }
  const {grades,name,marks,remaining,present,missed}=student
  const projection=remaining===null?(average(grades)>=state.target?'Meta atingida.':'Média abaixo da meta.'):remaining>10?'A meta exige mais de 10 nos períodos restantes. Consulte a regra de recuperação.':'Média mínima nos bimestres restantes: '+fmt(remaining)+'.'
  $('card').innerHTML='<h3>'+esc(name)+'</h3><p>Chamada nº '+(Number(index)+1)+' · Meta anual '+fmt(state.target)+'</p>'+
    '<div class="terms">'+grades.map((v,i)=>'<div>'+(i+1)+'º bimestre<strong>'+fmt(v)+'</strong></div>').join('')+'</div>'+
    '<h3>'+(remaining===null?'Média anual':'Média parcial')+' · '+fmt(average(grades))+'</h3><p>'+projection+'</p>'+
    '<p>Quatro bimestres de mesmo peso. O traço representa nota pendente e fica fora da média parcial.</p>'+
    '<h3>Frequência · '+percentage(marks)+'</h3><p>Presenças: '+present+' · Faltas: '+missed+' · Chamadas sem registro: '+(marks.length-present-missed)+'</p>'+
    '<p>Resumo para conferência do professor. Não substitui o boletim oficial.</p>'
}
$('person').onchange=individual
$('printOne').onclick=()=>{if($('person').value!=='')window.print()}
$('report').onclick=()=>{document.body.classList.remove('printing');window.print()}
function attendance(){
  const day=$('date').value
  if(!day){$('roll').textContent='Selecione uma data.';return}
  const row=state.days[day]||state.students.map(()=>'')
  $('roll').innerHTML=state.students.map((s,i)=>'<div class="item"><label>'+(i+1)+' · '+esc(s.name)+' <select><option value="">Pendente</option><option value="P">Presença</option><option value="F">Falta</option></select></label><span>'+percentage(Object.values(state.days).map(d=>d[i]))+'</span></div>').join('')||empty()
  $('roll').querySelectorAll('select').forEach((el,i)=>{
    el.value=row[i];el.onchange=()=>{row[i]=el.value;state.days[day]=row;changed();el.closest('.item').lastChild.textContent=percentage(Object.values(state.days).map(d=>d[i]))}
  })
}
$('date').onchange=attendance
$('all').onclick=()=>{
  const d=$('date').value
  if(!d||!state.students.length)return
  state.days[d]=state.students.map((s,i)=>state.days[d]?.[i]||'P')
  changed();attendance()
}
function events(){
  $('events').innerHTML=state.events.map(e=>'<div class="item"><label><input type="checkbox" '+(e.done?'checked':'')+'> '+esc(e.name)+'</label><span>'+(!e.done&&e.due<today?'Atrasada · ':'')+esc(date(e.due))+'</span><button>Excluir</button></div>').join('')||'<p>Nenhuma atividade cadastrada.</p>'
  $('events').querySelectorAll('.item').forEach((el,i)=>{
    el.querySelector('input').onchange=e=>{state.events[i].done=e.target.checked;changed();events()}
    el.querySelector('button').onclick=()=>{state.events.splice(i,1);changed();events()}
  })
}
$('schedule').onsubmit=e=>{
  e.preventDefault()
  if(!$('task').value.trim())return
  state.events.push({name:$('task').value.trim(),due:$('due').value,done:false})
  state.events.sort((a,b)=>a.due.localeCompare(b.due))
  $('task').value='';changed();events()
}
function download(data,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function verify(){
  if(demo)return
  const r=await fetch('/verificar?id='+group,{redirect:'error',cache:'no-store'})
  if(!r.ok||await r.text()!=='ok')throw Error('Não foi possível validar o acesso.')
}
$('example').onclick=()=>download(csv(parseList(example)),'modelo.csv')
$('export').onclick=async()=>{try{await verify();download(csv(state.students),'notas.csv')}catch(e){alert(e.message)}}
$('modelX').onclick=()=>download(workbook(parseList(example)),'modelo.xlsx')
$('exportX').onclick=async()=>{
  try{
    if(!state.students.length)return alert('Inclua alunos antes de exportar.')
    await verify()
    download(workbook(state.students),'notas.xlsx')
  }catch(e){alert(e.message)}
}
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  const token=++importVersion,version=revision
  try{
    if(file.size>2000000)throw Error('O arquivo ultrapassa 2 MB.')
    const excel=file.name.toLowerCase().endsWith('.xlsx')
    const text=excel?'':await file.text()
    let students
    if(excel)students=await excelRows(new Uint8Array(await file.arrayBuffer()))
    else if(file.name.toLowerCase().endsWith('.json')){
      students=JSON.parse(text).alunos.map(a=>{
        if(typeof a.nome_oficial!=='string'||!a.nome_oficial.trim()||a.nome_oficial.length>100)throw Error()
        return {name:a.nome_oficial,grades:Array(4).fill(null)}
      })
      if(!students.length||students.length>150)throw Error()
    }else students=parseList(text)
    if(token!==importVersion||version!==revision)return
    const count=students.flatMap(s=>s.grades).filter(n=>n!==null).length
    if(!confirm('Importar '+students.length+' alunos e '+count+' notas?'+((state.students.length||key)?' A lista atual, as notas, a frequência e a prova em andamento serão substituídas.':'')))return
    clearExam()
    state.students=students;state.days={};changed();show('grades')
  }catch(e){alert(e.constructor===Error&&e.message?e.message:'Confira o formato, o limite de 2 MB e o máximo de 150 alunos.')}
}
$('wipe').onclick=()=>{if(confirm('Descartar todo o painel desta aba, inclusive fotos e agenda?')){dirty=false;location.reload()}}
let restoreFile=null
function vault(file){
  importVersion++;vaultVersion++;restoreFile=file
  $('vaultTitle').textContent=file?'Restaurar cópia':'Salvar cópia'
  $('password').value='';$('warning').textContent=''
  $('vault').showModal()
}
$('backup').onclick=$('saveFile').onclick=()=>vault(null)
$('restore').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&f.size<5000000)vault(f);else alert('Selecione uma cópia de até 5 MB.')}
$('cancel').onclick=()=>$('vault').close()
$('vault').onclose=()=>{$('password').value='';restoreFile=null}
$('unlock').onsubmit=async e=>{
  e.preventDefault()
  const enc=new TextEncoder(),file=restoreFile,ver=revision,token=vaultVersion
  const submit=e.submitter
  submit.disabled=true
  try{
    const bytes=file?new Uint8Array(await file.arrayBuffer()):crypto.getRandomValues(new Uint8Array(28))
    const pass=await crypto.subtle.importKey('raw',enc.encode($('password').value),'PBKDF2',false,['deriveKey'])
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:bytes.slice(0,16),iterations:600000,hash:'SHA-256'},pass,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    const opts={name:'AES-GCM',iv:bytes.slice(16,28),additionalData:enc.encode('BT1:'+group)}
    if(file){
      const data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(opts,key,bytes.slice(28))))
      const next=validatePanel(data)
      try{await verify()}
      catch{
        if(token===vaultVersion)$('warning').textContent='Acesso à turma indisponível. Confira a conexão e a assinatura antes de restaurar.'
        return
      }
      if(token!==vaultVersion||!$('vault').open||ver!==revision)return
      if(!confirm('Substituir o painel e descartar a prova em andamento?'))return
      clearExam()
      state=next;revision++;dirty=false;show('overview')
    }else{
      const payload=await crypto.subtle.encrypt(opts,key,enc.encode(JSON.stringify(validatePanel(state))))
      if(token!==vaultVersion||!$('vault').open||ver!==revision)return
      if(payload.byteLength+28>=5000000)throw Error()
      download(new Blob([bytes,payload]),'turma-'+today+'.bt')
    }
    $('status').textContent=file?'Cópia restaurada.':'Download solicitado. Verifique o arquivo antes de fechar.'
    $('vault').close()
  }catch{if(token===vaultVersion)$('warning').textContent='Falha. Confira a senha, a turma de origem e o arquivo.'}
  finally{submit.disabled=false}
}
let key='',points=[],picture=null,current=null
const canvas=$('photo'), sheet=$('sheet')
function clearExam(){
  photoVersion++
  key='';picture=null;points=[]
  $('key').value='';$('prepared').hidden=true
  for(const id of ['card','person','gradeTable','roll','attention','metrics','chart','events','upcoming'])$(id).replaceChildren()
  $('newName').value='';$('task').value=''
  $('answers').replaceChildren();$('student').replaceChildren()
  canvas.width=1;canvas.hidden=true
  resetResult()
}
function paintSheet(answers=[]){
  const c=sheet.getContext('2d')
  c.fillStyle='white';c.fillRect(0,0,1200,1650)
  c.fillStyle='black';c.font='bold 40px Arial'
  c.fillText('BetterTeaching   /   '+key.length+' questões',84,66)
  c.font='28px Arial'
  c.fillText('Nome ____________________________________   Turma ___________',84,139)
  c.fillText('Preencha um círculo por questão com caneta preta.',84,195)
  const corners=[[100,300],[1100,300],[1100,1550],[100,1550]]
  corners.forEach(([x,y],i)=>{c.fillRect(x-17,y-17,34,34);c.fillText(i+1,x-8,y+(i<2?-30:54))})
  c.textAlign='center'
  for(let j=0;j<5;j++)c.fillText(letters[j],100+1000*bubble(0,j)[0],295)
  for(let i=0;i<key.length;i++){
    c.fillText(i+1,185,310+1250*bubble(i,0)[1])
    for(let j=0;j<5;j++){
      const [u,v]=bubble(i,j)
      c.beginPath();c.arc(100+1000*u,300+1250*v,18,0,Math.PI*2)
      c.lineWidth=2;c.stroke()
      if(answers[i]?.includes(letters[j]))c.fill()
    }
  }
  c.textAlign='left'
  return corners
}
function resetResult(){
  current=null;$('result').textContent='';$('transfer').hidden=true
}
function review(a){
  resetResult()
  $('answers').replaceChildren()
  a.forEach((v,i)=>{
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent=i+1+' '
    for(const choice of ['?',...letters,'-'])select.add(new Option(choice,choice))
    select.value=v
    select.onchange=()=>{resetResult();select.classList.toggle('unknown',select.value==='?')}
    select.onchange()
    label.append(select);$('answers').append(label)
  })
}
function prepare(){
  const value=$('key').value.toUpperCase().replace(/\s/g,'')
  if(!/^[A-E]{1,20}$/.test(value))return alert('Digite de 1 a 20 letras entre A e E.')
  photoVersion++;key=value;points=[];picture=null;canvas.hidden=$('reframe').hidden=true
  $('guide').textContent='Abra uma foto ou digite as respostas manualmente.'
  $('prepared').hidden=false;review(Array(key.length).fill('?'))
}
$('prepare').onclick=prepare
$('key').oninput=()=>{photoVersion++;$('prepared').hidden=true;key='';resetResult()}
$('print').onclick=()=>{paintSheet();document.body.classList.add('printing');window.print()}
window.addEventListener('afterprint',()=>document.body.classList.remove('printing'))
function guide(){
  const c=canvas.getContext('2d')
  c.putImageData(picture,0,0)
  c.strokeStyle='#1263ed';c.lineWidth=canvas.width/250
  points.forEach(([x,y])=>{c.beginPath();c.arc(x,y,canvas.width/48,0,7);c.stroke()})
  if(points.length<4){
    $('guide').textContent='Toque no centro do quadrado '+(points.length+1)+' de 4, seguindo a numeração da folha.'
    return
  }
  try{
    const a=scan(picture,points,key.length)
    review(a)
    $('guide').textContent='Confira a leitura. Questões pendentes de revisão: '+a.filter(v=>v==='?').length+'.'
  }catch(e){points=[];review(Array(key.length).fill('?'));$('guide').textContent=e.message+' Recomece pelo quadrado 1.'}
}
function openSheet(img,corners=[]){
  const ratio=Math.min(1,2200/Math.max(img.width,img.height))
  canvas.width=img.width*ratio;canvas.height=img.height*ratio
  const c=canvas.getContext('2d')
  c.drawImage(img,0,0,canvas.width,canvas.height)
  picture=c.getImageData(0,0,canvas.width,canvas.height)
  points=corners
  canvas.hidden=$('reframe').hidden=false
  review(Array(key.length).fill('?'));guide()
}
$('try').onclick=()=>{
  $('key').value='ABCDEABCDE';prepare()
  openSheet(sheet,paintSheet(['A','B','C','D','E','A','C','C','AD','']))
}
$('image').onchange=async e=>{
  const f=e.target.files[0];e.target.value=''
  if(!f)return
  const token=++photoVersion
  // Never leave the previous student's score available while opening another sheet.
  picture=null;points=[];canvas.hidden=$('reframe').hidden=true
  review(Array(key.length).fill('?'))
  $('guide').textContent='Abrindo a nova folha…'
  try{
    if(f.size>15000000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error()
    const img=await createImageBitmap(f)
    try{if(key&&token===photoVersion)openSheet(img)}
    finally{img.close()}
  }catch{
    if(token===photoVersion)$('guide').textContent='Foto indisponível. Use PNG, JPEG ou WebP de até 15 MB.'
  }
}
$('reframe').onclick=()=>{points=[];review(Array(key.length).fill('?'));guide()}
canvas.onclick=e=>{
  if(points.length>=4)return
  const r=canvas.getBoundingClientRect()
  points.push([(e.clientX-r.x)*canvas.width/r.width,(e.clientY-r.y)*canvas.height/r.height]);guide()
}
$('calculate').onclick=()=>{
  try{
    const a=Array.from($('answers').querySelectorAll('select'),s=>s.value)
    current=score(key,a)
    const errors=a.flatMap((v,i)=>v===key[i]?[]:[i+1])
    $('result').textContent=current.hits+' de '+key.length+' acertos · Nota '+fmt(current.value)+(errors.length?' · Erros ou brancos: '+errors.join(', '):'')
    $('student').replaceChildren(new Option('Selecione',''),...state.students.map((s,i)=>new Option((i+1)+' · '+s.name,i)))
    $('transfer').hidden=!state.students.length
  }catch(e){alert(e.message)}
}
$('record').onclick=()=>{
  const s=state.students[$('student').value],j=Number($('term').value)-1
  if(!s||!current)return alert('Selecione o aluno.')
  if(!confirm('Linha '+(Number($('student').value)+1)+' · '+s.name+' · '+(j+1)+'º bimestre. Alterar de '+fmt(s.grades[j])+' para '+fmt(current.value)+'?'))return
  s.grades[j]=current.value;changed()
  // Keep the answer key, but require a new reading for the next student.
  prepare()
  canvas.width=1
  $('result').textContent='Nota registrada no painel local. Nenhum lançamento no SIGEDUC.'
}
show('overview')
