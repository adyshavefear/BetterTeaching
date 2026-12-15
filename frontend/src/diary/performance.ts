export type Mark=number|null
export type StudentReport={chamada:number,aluno:string,presencas:number,faltas:number,notas:Mark[]}
export function mean(values:Mark[]):Mark{
  const valid=values.filter((n):n is number=>n!==null)
  return valid.length?valid.reduce((sum,value)=>sum+value,0)/valid.length:null
}
export function performance(row:StudentReport,target:number,recoveryTarget:number){
  const terms=Array.from({length:4},(_,i)=>mean(row.notas.slice(i*3,i*3+3)))
  const average=mean(terms)
  const days=row.presencas+row.faltas
  const missing=terms.filter(v=>v===null).length
  const up=(value:number)=>Math.max(0,Math.ceil(value*10-1e-8)/10)
  const needed=missing?up((target*4-(average??0)*(4-missing))/missing):null
  const risk=average!==null && average+1e-9<target
  return {...row,terms,average,days,needed,risk,
    recovery:average===null||!risk?null:up(2*recoveryTarget-average),
    frequency:days?row.presencas*100/days:null}
}

export type Roster={turma:string,bimestre:number,alunos:{id_aluno:string,nome_oficial:string}[]}
export function validateRoster(data:Roster){
  if(!data||typeof data.turma!=='string'||!data.turma.trim()||!Number.isInteger(data.bimestre)
      ||data.bimestre<1||data.bimestre>4||!Array.isArray(data.alunos)||!data.alunos.length||data.alunos.length>200)
    throw Error('Use a chamada JSON do assistente com 1 a 200 alunos.')
  const ids=new Set<string>()
  return data.alunos.map((a,i)=>{
    if(!a||typeof a.id_aluno!=='string'||!a.id_aluno.trim()||a.id_aluno.trim()!==a.id_aluno||a.id_aluno.length>128
      ||typeof a.nome_oficial!=='string'||!a.nome_oficial.trim()||ids.has(a.id_aluno))
      throw Error('Identificação ausente, repetida ou inválida na linha '+(i+1)+'.')
    ids.add(a.id_aluno)
    return {aluno:a.id_aluno,chamada:i+1}
  })
}

export async function transfer(data:Roster,rows:StudentReport[],term:number){
  const roster=validateRoster(data)
  if(data.bimestre!==term||roster.length!==rows.length||
     roster.some((item,i)=>item.chamada!==rows[i].chamada||item.aluno!==rows[i].aluno))
    throw Error('Bimestre, códigos ou ordem divergentes. Reabra a chamada correta.')
  const input=JSON.stringify([data.turma,term,data.alunos.map(a=>[a.id_aluno,a.nome_oficial])])
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))
  const origemHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
  const notas=rows.map((r,i)=>[i,...r.notas.slice((term-1)*3,term*3)]).filter(line=>line.slice(1).some(v=>v!==null))
  if(!notas.length)throw Error('Não há notas para transferir neste bimestre.')
  return {origemHash,notas}
}
