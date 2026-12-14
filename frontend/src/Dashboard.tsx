import Arrow from "./Arrow"
import {useState} from 'react'

export type Classroom={nome:string,ano:number,codigo:string,matriculas:number,lancadas:number,media:number|null}
const symbols=[
  'M3 5q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2ZM12 7v14',
  'M21 12a9 9 0 1 1-9-9q2 0 4 1M9 11l3 3 9-9',
  'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2'
]
export function Totals({items}:{items:[string,number][]}){
  return <div className="totals" aria-live="polite">{items.map(([title,value],i)=>
    <div key={title}><span><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[i]}/></svg>{title}</span><b>{value}</b></div>)}</div>
}
export default function Dashboard({classes,open}:{classes:Classroom[],open?:(c:Classroom)=>void}){
  const [pending,setPending]=useState(false)
  const size=classes.reduce((n,c)=>n+c.matriculas,0)
  const done=classes.reduce((n,c)=>n+c.lancadas,0)
  const shown=classes.filter(c=>!pending||c.lancadas<c.matriculas)
  return <div className="board">
    <Totals items={[['Matrículas',size],['Notas lançadas',done],['Notas pendentes',size-done]]}/>
    <div className="row"><h3>Por turma <span>{shown.length}</span></h3>
      <label className="check"><input type="checkbox" checked={pending} onChange={e=>setPending(e.target.checked)}/>Só com pendências</label>
    </div>
    {!shown.length?<p>{pending?'Nenhuma pendência nesta avaliação.':'Crie sua primeira turma para começar a chamada.'}</p>:
      <ul className="classes">{shown.map(c=>{
        const percent=c.matriculas?100*c.lancadas/c.matriculas:0
        const content=<>
          <span className="className"><b>{c.nome}</b> · {c.ano}</span>
          <span className="bar">{c.matriculas?c.lancadas+' de '+c.matriculas+' notas':'Sem matrículas'}<i><span style={{width:percent+'%'}}/></i></span>
          <span>Média <b>{c.media?.toLocaleString('pt-BR',{maximumFractionDigits:2})??'—'}</b></span>
          {open&&<span className="open">Abrir diário <Arrow/></span>}
        </>
        return <li key={c.codigo}>{open?<button onClick={()=>open(c)}>{content}</button>:<div>{content}</div>}</li>
      })}</ul>}
  </div>
}
