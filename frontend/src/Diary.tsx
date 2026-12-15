import Reports,{History} from './diary/Reports'
import {useEffect,useState,type FormEvent} from 'react'

import RosterImport from './diary/RosterImport'
import PhotoReview from './diary/PhotoReview'
import type {Entry,Student} from './diary/roster'
type Props={code:string,title:string,initialTerm:string,initialExam:string,request:(path:string,data?:object,method?:string)=>Promise<any>}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date())

export default function Diary({code,title,request,initialTerm,initialExam}:Props){
  const [tab,setTab]=useState(0)
  const [term,setTerm]=useState(initialTerm)
  const [exam,setExam]=useState(initialExam)
  const [date,setDate]=useState(today)
  const [rows,setRows]=useState<Entry[]>([])
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('')
  const [revision,setRevision]=useState(0)
  const [loaded,setLoaded]=useState(false)
  const base='/turmas/'+code
  const query='?bimestre='+term+'&avaliacao='+exam
  const page=base+'/diario'+query+'&data='+date
  useEffect(()=>{
    let current=true
    setLoaded(false);setRows([]);setMessage('');setBusy(true)
    if(!date){setBusy(false);return}
    request(page).then(data=>{if(current){setRows(data);setLoaded(true)}})
      .catch(()=>{if(current)setMessage('Não foi possível consultar a turma. Verifique seu acesso.')})
      .finally(()=>{if(current)setBusy(false)})
    return ()=>{current=false}
  },[page])

  async function batch(type:'alunos'|'notas',list:Student[]){
    const path=type==='alunos'?'/alunos/lote':'/notas/lote'+query
    setBusy(true);setMessage('')
    let saved=false
    try{
      await request(base+path,list)
      saved=true
      setRows(await request(page))
      setRevision(n=>n+1)
      setMessage(list.length+(type==='alunos'?' matrícula(s) registrada(s).':' nota(s) salva(s).'))
    }catch(error){
      setLoaded(false);setRows([])
      setMessage((saved?'Lote gravado.':(error as Error).message)+' Reabra a turma para atualizar os registros.')
    }finally{setBusy(false)}
  }
  const grades=rows.flatMap(row=>row.nota===null?[]:[row.nota])
  const mean=grades.length?(grades.reduce((a,b)=>a+b,0)/grades.length).toLocaleString('pt-BR',{maximumFractionDigits:2}):'—'

  async function save(event:FormEvent<HTMLFormElement>,entry?:Entry){
    event.preventDefault()
    const form=event.currentTarget
    const data=new FormData(form)
    setBusy(true);setMessage('')
    try{
      if(!entry){
        await request(base+'/alunos',{aluno:data.get('aluno'),chamada:Number(data.get('chamada'))})
        form.reset()
        setRows(await request(page))
        setRevision(n=>n+1)
        setMessage('Aluno incluído na chamada.')
      }else{
        const chamada=entry.chamada
        const isGrade=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='nota'
        if(isGrade){
          if(!data.get('nota')){setMessage('Informe uma nota, inclusive se for zero.');return}
          const nota=Number(data.get('nota'))
          await request(base+'/notas'+query,{chamada,nota},'PUT')
          setRows(list=>list.map(r=>r.chamada===chamada?{...r,nota}:r))
        }else{
          const presenca=data.get('presenca') as Entry['presenca']
          if(!presenca){setMessage('Escolha presença ou falta.');return}
          await request(base+'/frequencia?data='+date,{chamada,presenca},'PUT')
          setRows(list=>list.map(r=>r.chamada===chamada?{...r,presenca}:r))
        }
        setMessage((isGrade?'Nota salva':'Frequência salva')+' para '+entry.aluno+'.')
      }
    }catch(error){
      setLoaded(false);setRows([])
      setMessage((error as Error).message+' Reabra a turma para consultar os registros.')
    }finally{setBusy(false)}
  }
  return <div>
    <div className="tabs" role="group" aria-label="Área da turma">
      {['Diário','Boletins e gráficos','Histórico','SIGEDUC'].map((name,i)=>
        <button key={i} disabled={busy} aria-pressed={tab===i} onClick={()=>setTab(i)}>{name}</button>)}
    </div>
    {tab===2?<History base={base} request={request}/>:tab!==0?
      <Reports key={tab} title={title} base={base} term={+term} request={request} portal={tab===3}/>:null}
    <div hidden={tab!==0}>
    <form onSubmit={event=>save(event)}>
      <fieldset disabled={busy||!date}><legend>Adicionar aluno</legend>
        <div className="inputs">
          <label>Nº da chamada<input name="chamada" type="number" min="1" max="9999" required/></label>
          <label>Código fictício<input name="aluno" maxLength={128} required placeholder="Ex. A01"/></label>
        </div>
        <button>Matricular</button>
      </fieldset>
    </form>
    <h2>Diário da turma</h2>
    <p>A nota vale para a avaliação escolhida. A frequência vale para o dia. Salve cada campo antes de trocar os filtros.</p>
    <fieldset className="inputs" disabled={busy}>
      <label>Bimestre<select value={term} onChange={e=>setTerm(e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Avaliação<select value={exam} onChange={e=>setExam(e.target.value)}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Data da aula<input type="date" value={date} required onChange={e=>setDate(e.target.value)}/></label>
    </fieldset>
    <div role="status">{busy?'Aguarde…':message||(!date?'Selecione uma data.':rows.length+' na chamada')}</div>
    {loaded&&<>
      <section aria-label="Resumo da avaliação">
        <div>Média<b>{mean}</b></div>
        <div>Notas pendentes<b>{rows.length-grades.length}</b></div>
        <div>Faltas no dia<b>{rows.filter(r=>r.presenca==='F').length}</b></div>
      </section>
      <fieldset disabled={busy} key={page+'-'+revision}>
        <RosterImport rows={rows} commit={list=>batch('alunos',list)}/>
        {rows.length>0&&<PhotoReview key={grades.length} rows={rows} period={term+'º bimestre · Avaliação '+exam} commit={list=>batch('notas',list)}/>}
      </fieldset>
    </>}
    {rows.map(r=><form key={page+'-'+revision+'-'+r.chamada} onSubmit={event=>save(event,r)}>
      <fieldset disabled={busy}><legend>{r.chamada} · {r.aluno}</legend>
        <div className="inputs">
          <label>Nota · {r.nota??'pendente'}<input name="nota" type="number" min="0" max="10" step="0.1" defaultValue={r.nota??''}/></label>
          <button value="nota">Salvar nota</button>
          <label>Frequência<select name="presenca" defaultValue={r.presenca??''}>
            <option value="">Pendente</option><option value="P">Presença</option><option value="F">Falta</option>
          </select></label>
          <button value="frequencia">Salvar frequência</button>
        </div>
      </fieldset>
    </form>)}
    </div>
  </div>
}
