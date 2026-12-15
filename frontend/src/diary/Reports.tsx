import {useEffect,useState} from 'react'
import {mean,performance,transfer,type Mark,type StudentReport,type Roster} from './performance'
import {workbook} from '../../../web/excel.mjs'

type Props={base:string,title:string,term:number,request:(path:string)=>Promise<any>}
type EventRow={id:number,chamada:number,campo:string,antes:string|null,depois:string,autor:string,data:string}
const fmt=(n:Mark)=>n===null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:2})
const need=(n:Mark)=>n!==null&&n>10?'Acima de 10':fmt(n)
function download(file:Blob,name:string){
  const url=URL.createObjectURL(file)
  const a=document.createElement('a')
  a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export function History({base,request}:Pick<Props,'base'|'request'>){
  const [events,setEvents]=useState<EventRow[]>([])
  const [more,setMore]=useState(false)
  const [message,setMessage]=useState('Carregando histórico…')
  async function load(before?:number){
    setMore(false)
    try{
      const data:EventRow[]=await request(base+'/historico'+(before?'?antes='+before:''))
      setEvents(old=>before?[...old,...data]:data)
      setMessage(!before&&!data.length?'Ainda não há alterações registradas.':'')
      setMore(data.length===50)
    }catch{setEvents([]);setMessage('Não foi possível consultar o histórico. Confira seu acesso.')}
  }
  useEffect(()=>{void load()},[base])
  return <div className="report">
    <h2>Histórico de lançamentos</h2>
    <p>Notas e frequência registradas desde a ativação do histórico. Horário de Brasília.</p>
    <div role="status">{message}</div>
    {events.map(e=><div className="event" key={e.id}>
      <b>Chamada {e.chamada} · {e.campo}</b>
      <span>{e.antes??'Sem registro'} → {e.depois}</span>
      <div>{new Date(e.data).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} · {e.autor}</div>
    </div>)}
    {more&&<button onClick={()=>void load(events[events.length-1].id)}>Ver anteriores</button>}
  </div>
}

function PortalFile({rows,term}:{rows:StudentReport[],term:number}){
  const [error,setError]=useState('')
  const [batch,setBatch]=useState<{data:Roster,payload:Awaited<ReturnType<typeof transfer>>}|null>(null)
  const [busy,setBusy]=useState(false)
  const [ok,setOk]=useState(false)
  async function check(input:HTMLInputElement){
    const file=input.files?.[0]
    if(!file)return
    input.value=''
    setBusy(true);setError('');setOk(false);setBatch(null)
    try{
      if(file.size>512000)throw Error('Arquivo acima de 500 KB.')
      const data=JSON.parse(await file.text())
      setBatch({data,payload:await transfer(data,rows,term)})
    }catch(e){setError(e instanceof SyntaxError?'JSON inválido.':(e as Error).message)}
    finally{setBusy(false)}
  }
  return <div className="report">
    <h2>Preparar notas para o SIGEDUC</h2>
    <p>Use o JSON gerado por <code>python script_notas.py turma turma.json {term}</code>. Os nomes são conferidos localmente. O download não publica notas.</p>
    <label>Chamada oficial · {term}º bimestre<input type="file" accept=".json" disabled={busy} onChange={e=>void check(e.target)}/></label>
    <div role="alert">{error}</div>
    {batch&&<>
      <h3>{batch.data.turma}</h3>
      <p>Confira turma, disciplina, aluno e os três campos. Traços serão ignorados. Se houver divergência, descarte o lote.</p>
      {batch.payload.notas.map(([index,...grades])=>{
        const i=index as number
        return <div className="event" key={i}><b>{i+1} · {batch.data.alunos[i].nome_oficial}</b>
          <span>{grades.map((v,j)=>'A'+(j+1)+' '+fmt(v)).join(' · ')}</span></div>
      })}
      <label className="check"><input type="checkbox" checked={ok} onChange={e=>setOk(e.target.checked)}/>Conferi a turma, a disciplina e cada nota.</label>
      <button disabled={!ok} onClick={()=>download(new Blob([JSON.stringify(batch.payload)],{type:'application/json'}),'notas.json')}>Baixar lote conferido</button>
      <p>Somente em homologação, após revisar os dados, execute <code>python script_notas.py preencher notas.json {term}</code>. O portal pode salvar cada alteração imediatamente.</p>
    </>}
  </div>
}

export default function Reports({base,title,term,request,portal}:Props & {portal:boolean}){
  const [rows,setRows]=useState<StudentReport[]>([])
  const [message,setMessage]=useState('Consultando turma…')
  const [student,setStudent]=useState(0)
  const [target,setTarget]=useState(7)
  const [recovery,setRecovery]=useState(6)
  const [riskOnly,setRiskOnly]=useState(false)
  useEffect(()=>{
    let active=true
    request(base+'/boletins').then((data:StudentReport[])=>{
      if(active){setRows(data);setMessage(data.length?'':'Cadastre alunos no diário primeiro.')}
    }).catch(()=>{if(active)setMessage('Não foi possível carregar a turma. Confira seu acesso.')})
    return ()=>{active=false}
  },[base])
  if(message)return <p role="status">{message}</p>
  if(portal)return <PortalFile rows={rows} term={term}/>
  const all=rows.map(row=>performance(row,target,recovery))
  const list=all.filter(r=>student?r.chamada===student:!riskOnly||r.risk)
  const choices=Array.from({length:100},(_,i)=><option key={i} value={(i+1)/10}>{fmt((i+1)/10)}</option>)
  const below=all.filter(r=>r.risk).length
  function excel(){
    const records=list.map(row=>({name:row.aluno,grades:row.terms.map(v=>v===null?null:Math.round(v*100)/100)}))
    download(workbook(records),'medias-bimestrais.xlsx')
  }
  return <div className="report printable">
    <small>{title}</small>
    <h2>{student?'Boletim individual':'Desempenho da turma'}</h2>
    <div className="inputs noPrint">
      <label>Boletim de<select value={student} onChange={e=>{setStudent(+e.target.value);setRiskOnly(false)}}>
        <option value={0}>Turma inteira</option>
        {all.map(r=><option key={r.chamada} value={r.chamada}>{r.chamada} · {r.aluno}</option>)}</select></label>
      <label>Meta anual<select value={target} onChange={e=>setTarget(+e.target.value)}>{choices}</select></label>
      <label>Meta após recuperação<select value={recovery} onChange={e=>setRecovery(+e.target.value)}>{choices}</select></label>
    </div>
    {!student&&<label className="check noPrint"><input type="checkbox" checked={riskOnly} onChange={e=>setRiskOnly(e.target.checked)}/>Somente abaixo da meta ({below})</label>}
    <p>Meta anual {fmt(target)} · Meta após recuperação {fmt(recovery)}. A média considera apenas avaliações lançadas, com pesos iguais dentro de cada bimestre. Bimestres com nota têm o mesmo peso.</p>
    <p>Simulação de recuperação pela média simples entre a média atual e a prova final. O alerta indica acompanhamento, sem determinar reprovação. Confira as regras da escola.</p>
    {list.length===0?<p>Ninguém abaixo da meta com as notas disponíveis.</p>:<>
      <div className="actions noPrint">
        <button onClick={()=>window.print()}>Imprimir ou salvar PDF</button>
        <button className="link" onClick={excel}>Excel · Médias B1 a B4</button>
      </div>
      <h3>{student?'Evolução individual':riskOnly?'Médias abaixo da meta anual · grupo filtrado':'Médias por bimestre'}</h3>
      <div className="trend">{[0,1,2,3].map(i=>{
        const score=mean(list.map(r=>r.terms[i]))
        return <div key={i}><span>{i+1}º bim.</span><meter min="0" max="10" value={score??0} aria-label={'Média do bimestre '+(i+1)} aria-valuetext={score===null?'Sem nota':fmt(score)}/><b>{fmt(score)}</b></div>
      })}</div>
      {list.map(r=><article className="student" key={r.chamada}>
        <div className="row"><h3>{r.chamada} · {r.aluno}</h3><strong className={r.risk?'alert':''}>{r.average===null?'Sem notas':r.risk?'Abaixo da meta':'Na meta ou acima'}</strong></div>
        <div className="termList">{r.terms.map((v,i)=><div key={i}>B{i+1} <b>{fmt(v)}</b><div>{r.notas.slice(i*3,i*3+3).map(fmt).join(' / ')}</div></div>)}</div>
        <p>Média atual <b>{fmt(r.average)}</b> · Frequência {r.frequency===null?'sem registros':fmt(r.frequency)+'%'} · {r.presencas} presenças · {r.faltas} faltas</p>
        {r.needed!==null&&<div>Média necessária nos bimestres sem nota · {need(r.needed)}</div>}
        {r.risk&&<div>Recuperação estimada com a média atual · <b>{need(r.recovery)}</b></div>}
      </article>)}
      <p>As três avaliações aparecem na ordem A1 / A2 / A3. O traço indica ausência de lançamento. Frequência calculada sobre as aulas registradas.</p>
    </>}
  </div>
}
