import {useState} from 'react'
import Arrow from './Arrow'
import Dashboard from './Dashboard'
import Landscape from './Landscape'
import Notebook from './Notebook'

export function Brand(){
  return <span className="brand"><svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
    <path d="M1 6q9-1 16 5v21Q10 26 1 27Z" fill="#6c94ff"/>
    <path d="M35 6q-9-1-16 5v21q7-6 16-5Z" fill="#2d51d8"/>
    <path d="M10 12l6 6L29 4" fill="none" stroke="#162961" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>BetterTeaching</span>
}

const demoClasses=[
  {nome:'6º A',ano:2026,codigo:'a',matriculas:24},
  {nome:'7º B',ano:2026,codigo:'b',matriculas:30},
  {nome:'8º A',ano:2026,codigo:'c',matriculas:26}
]
const examples=[
  [{lancadas:24,media:8.1},{lancadas:22,media:7.45},{lancadas:10,media:6.8}],
  [{lancadas:20,media:7.8},{lancadas:30,media:8.2},{lancadas:26,media:7.9}],
  [{lancadas:24,media:8.4},{lancadas:30,media:8.3},{lancadas:26,media:8.1}]
]
export default function Home({login,simulate}:{login:()=>void,simulate:()=>void}){
  const [exam,setExam]=useState(0)
  const classes=demoClasses.map((group,i)=>({...group,...examples[exam][i]}))
  return <>
    <Landscape/>
    <div className="hero">
      <div className="eyebrow"><i/> Diário digital para professores</div>
      <h1>Da chamada à nota,<br/><em>tudo em dia.</em></h1>
      <p>Organize suas turmas, confira notas por foto e acompanhe o que falta lançar em cada avaliação.</p>
      <div className="actions">
        <button onClick={login}>Acessar diário <Arrow/></button>
        <a href="#demonstracao">Explorar painel <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 2v15m-6-6 6 6 6-6"/></svg></a>
      </div>
    </div>
    <div id="demonstracao" className="demo">
      <div className="demoTop">
        <div><small>Demonstração · Dados fictícios</small><h2>Minhas turmas</h2></div>
        <div className="switch" role="group" aria-label="Avaliação de exemplo">
          {examples.map((_,i)=><button key={i} aria-pressed={i===exam} onClick={()=>setExam(i)}>Av. {i+1}</button>)}
        </div>
      </div>
      <Dashboard classes={classes}/>
    </div>
    <div className="features" id="recursos">
      <small>Recursos do diário</small><h2>Do caderno para a tela</h2>
      <div className="tiles">
        <article>
          <div className="sheet" aria-hidden="true">{['A01','A02','A03'].map((id,i)=><div key={id}><b>0{i+1}</b>{id}<span/></div>)}</div>
          <h3>Chamada por planilha</h3><p>Cole duas colunas ou importe um CSV. Confira a ordem dos alunos antes de salvar.</p>
        </article>
        <article>
          <div className="scan" aria-hidden="true"><div>8,5<br/>7,0<br/>9,0</div><i/></div>
          <h3>Notas por foto</h3><p>Recorte a coluna do caderno e revise cada sugestão antes de lançar. A foto fica no dispositivo.</p>
        </article>
        <article>
          <div className="chart" aria-hidden="true"><i/><i/><i/><i/></div>
          <h3>Progresso por turma</h3><p>Consulte a média da avaliação e filtre as turmas com notas pendentes.</p>
        </article>
      </div>
    </div>
    <div className="invite"><div><small>Simulador de média</small><h2>Quanto falta para a meta?</h2>
      <p>Teste diferentes notas nos quatro bimestres sem alterar o diário.</p>
      <button onClick={simulate}>Simular média <Arrow/></button></div>
      <Notebook/>
    </div>
  </>
}
