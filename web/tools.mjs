export function grade(v){
  const s=String(v??'').trim()
  if(!s)return null
  if(!/^(?:[0-9]([.,][0-9])?|10([.,]0)?)$/.test(s))throw Error('Use notas de 0 a 10 com até uma casa decimal.')
  return Number(s.replace(',','.'))
}
export function average(values){
  const valid=values.filter(n=>n!==null)
  return valid.length?valid.reduce((a,b)=>a+b,0)/valid.length:null
}
export function needed(grades,target){
  const remaining=grades.filter(n=>n===null).length
  if(!remaining)return null
  return Math.max(0,Math.ceil((4*target-grades.reduce((a,b)=>a+(b??0),0))*10/remaining-1e-8)/10)
}
function csvFields(line){
  // A semicolon inside a quoted name must never move grade columns.
  const fields=[]
  const field=/(?:\s*"((?:[^"]|"")*)"\s*|([^";]*))(;|$)/y
  for(;;){
    const match=field.exec(line)
    if(!match)throw Error('Campo CSV inválido.')
    fields.push((match[1]?.replaceAll('""','"')??match[2]).trim())
    if(!match[3])return fields
  }
}
export function parseList(text){
  const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(s=>s.trim()).map(csvFields)
  if(rows[0]?.[0].toLowerCase()==='nome'){
    const header=rows.shift()
    if(header.length>5||header.slice(1).some((s,i)=>s.toUpperCase()!=='B'+(i+1)))
      throw Error('Use Nome;B1;B2;B3;B4 nessa ordem.')
  }
  if(!rows.length||rows.length>150)throw Error('Inclua de 1 a 150 alunos.')
  return rows.map(([name,...notes],i)=>{
    if(!name||name.length>100||notes.length>4||(!notes.length&&name.includes(',')))throw Error('Confira a linha '+(i+1)+' do CSV.')
    return {name,grades:Array.from({length:4},(_,j)=>grade(notes[j]))}
  })
}
function validDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d$/.test(value))return false
  const d=new Date(value)
  return Number.isFinite(d.valueOf())&&d.toISOString().slice(0,10)===value
}
export function validatePanel(data){
  // Validate the entire decrypted snapshot before replacing any live data.
  const {target,students,days,events}=data
  const text=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
  if(typeof target!=='number'||!grade(target)||!Array.isArray(students)||students.length>150||
     !students.every(s=>text(s.name,100)&&Array.isArray(s.grades)&&s.grades.length===4&&s.grades.every(g=>grade(g)===g))||
     !days||typeof days!=='object'||Array.isArray(days)||
     !Object.entries(days).every(([d,row])=>validDate(d)&&Array.isArray(row)&&row.length===students.length&&row.every(v=>['','P','F'].includes(v)))||
     !Array.isArray(events)||!events.every(e=>text(e.name,90)&&validDate(e.due)&&typeof e.done==='boolean'))
    throw Error('Dados da cópia inválidos.')
  return {target,students,days,events}
}
export function csv(data){
  return '\uFEFFNome;B1;B2;B3;B4\r\n'+data.map(({name,grades})=>{
    const safe=name.replace(/^[\s]*[=+@-]/,x=>"'"+x).replaceAll('"','""')
    return ['"'+safe+'"',...grades.map(g=>String(g??'').replace('.',','))].join(';')
  }).join('\r\n')
}
export const letters='ABCDE'
export function score(key,answers){
  if(!/^[A-E]{1,20}$/.test(key)||answers.length!==key.length||answers.some(a=>!['-',...letters].includes(a)))throw Error('Revise todas as respostas. Use o traço para anular ou indicar uma questão em branco.')
  const hits=answers.filter((a,i)=>a===key[i]).length
  return {hits,value:Math.round(100*hits/key.length)/10}
}
// Coordinates within the four registration marks, clockwise from top left.
export const bubble=(i,j)=>[.22+.16*j,(i+.6)/20.2]
export function project(points){
  const [a,b,c,d]=points
  for(let i=0;i<4;i++){
    const [x,y]=points[i], [u,v]=points[(i+1)%4], [p,q]=points[(i+2)%4]
    if((u-x)*(q-y)-(v-y)*(p-x)<5000)throw Error('Confira os quatro cantos e a resolução da foto.')
  }
  const x1=b[0]-c[0],x2=d[0]-c[0],x3=a[0]-b[0]+c[0]-d[0]
  const y1=b[1]-c[1],y2=d[1]-c[1],y3=a[1]-b[1]+c[1]-d[1]
  const det=x1*y2-x2*y1
  const g=(x3*y2-x2*y3)/det,h=(x1*y3-x3*y1)/det
  return (u,v)=>[0,1].map(k=>(a[k]+(b[k]*(1+g)-a[k])*u+(d[k]*(1+h)-a[k])*v)/(1+g*u+h*v))
}
export function scan({width,height,data},points,count){
  const map=project(points)
  return Array.from({length:count},(_,i)=>{
    const fills=[...letters].map((_,j)=>{
      const [u,v]=bubble(i,j)
      let total=0,n=0
      for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){
        if(x*x+y*y>25)continue
        const [px,py]=map(u+x*.002,v+y*.00155).map(Math.round)
        if(px<0||py<0||px>=width||py>=height)throw Error('Há marcações fora da foto.')
        const k=(py*width+px)*4
        total+=(data[k]+2*data[k+1]+data[k+2])/4<130?1:0
        n++
      }
      return total/n
    })
    const top=Math.max(...fills)
    return top>.64&&fills.filter(f=>f>.19).length===1?letters[fills.indexOf(top)]:'?'
  })
}

// Never infer which of the portal's three fields holds a final grade.
export function alignTerm(students,roster,term){
  if(![1,2,3,4].includes(term)||!roster.length||students.length!==roster.length)
    throw Error('Confira a quantidade de alunos e o bimestre.')
  const clean=s=>s.normalize('NFC').trim().toLocaleUpperCase('pt-BR')
  const names=students.map(s=>clean(s.name))
  if(new Set(names).size!==names.length||names.some((name,i)=>name!==clean(roster[i].nome_oficial)))
    throw Error('A ordem ou os nomes divergem, ou há homônimos. Confira a chamada e use a revisão manual.')
  const marks=students.map(s=>s.grades[term-1])
  if(marks.every(x=>x===null))throw Error('Não há notas nesse bimestre.')
  return marks
}

export function studentReport(state,index){
  if(!Number.isInteger(index)||index<0||index>=state.students.length)return null
  const {name,grades}=state.students[index]
  const marks=Object.values(state.days).map(day=>day[index])
  return {name,grades,marks,remaining:needed(grades,state.target),
    present:marks.filter(v=>v==='P').length,missed:marks.filter(v=>v==='F').length}
}
