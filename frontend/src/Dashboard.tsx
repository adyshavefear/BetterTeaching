import Arrow from "./Arrow"
import {useState} from 'react'

export type Classroom={nome:string,ano:number,codigo:string,matriculas:number,lancadas:number,media:number|null}
const samples:Classroom[]=[
  {nome:'6º A',ano:2026,codigo:'a',matriculas:24,lancadas:24,media:8.1},
  {nome:'7º B',ano:2026,codigo:'b',matriculas:30,lancadas:22,media:7.45},
  {nome:'8º A',ano:2026,codigo:'c',matriculas:26,lancadas:10,media:6.8}
]
export function Totals({items}:{items:[string,number][]}){
  return <div className="totals">{items.map(([title,value])=>
    <div key={title}><span>{title}</span><b>{value}</b></div>)}</div>
}
export default function Dashboard({classes=samples,open}:{classes?:Classroom[],open?:(c:Classroom)=>void}){
  const [pending,setPending]=useState(false)
  const size=classes.reduce((n,c)=>n+c.matriculas,0)
  const done=classes.reduce((n,c)=>n+c.lancadas,0)
  const shown=classes.filter(c=>!pending||c.lancadas<c.matriculas)
  return <div className="board">
    <Totals items={[['Matrículas',size],['Notas lançadas',done],['Notas pendentes',size-done]]}/>
    <div className="row"><h3>Turmas ({shown.length})</h3>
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
