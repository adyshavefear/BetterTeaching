import {useEffect,useState,type FormEvent} from 'react'

type Entry={chamada:number,aluno:string,nota:number|null,presenca:'P'|'F'|null}
type Props={code:string,request:(path:string,data?:object,method?:string)=>Promise<any>}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date())

export default function Diary({code,request}:Props){
  const [term,setTerm]=useState('1')
  const [exam,setExam]=useState('1')
  const [date,setDate]=useState(today)
  const [rows,setRows]=useState<Entry[]>([])
  const [busy,setBusy]=useState(true)
  const [message,setMessage]=useState('')
  const base='/turmas/'+code
  const query='?bimestre='+term+'&avaliacao='+exam
  const page=base+'/diario'+query+'&data='+date
  useEffect(()=>{
    let current=true
    setRows([]);setMessage('');setBusy(true)
    if(!date){setBusy(false);return}
    request(page).then(data=>{if(current)setRows(data)})
      .catch(()=>{if(current)setMessage('Não foi possível consultar a turma. Verifique seu acesso.')})
      .finally(()=>{if(current)setBusy(false)})
    return ()=>{current=false}
  },[page])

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
      setRows([])
      setMessage((error as Error).message+' Reabra a turma para consultar os registros.')
    }finally{setBusy(false)}
  }
  return <div>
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
    {rows.map(r=><form key={page+r.chamada} onSubmit={event=>save(event,r)}>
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
}
