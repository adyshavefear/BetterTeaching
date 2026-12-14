import Arrow from "./Arrow"
import Dashboard from './Dashboard'
import Notebook from './Notebook'

export function Brand(){
  return <span className="brand"><svg aria-hidden="true" width="34" height="34" viewBox="0 0 36 36" fill="currentColor">
    <path d="M1 4Q10 3 16.5 9V33Q10 27 1 28ZM35 4Q25 3 19.5 9V33Q25 27 35 28Z"/>
    <path d="m9 16 6 6L27 10" fill="none" stroke="#d3ed83" strokeWidth="3.5" strokeLinecap="round"/>
  </svg>BetterTeaching</span>
}

export default function Home({login,simulate}:{login:()=>void,simulate:()=>void}){
  return <>
    <div className="hero">
      <div className="intro">
        <div className="eyebrow"><i/> Diário digital para professores</div>
        <h1>Seu diário de<br/>classe <em>em dia.<svg aria-hidden="true" viewBox="0 0 240 18"><path d="M3 15Q104 -2 236 9Q133 5 54 16" fill="none" stroke="#f37f4c" strokeWidth="5" strokeLinecap="round"/></svg></em></h1>
        <p>Organize a chamada, confira notas por foto e acompanhe cada turma em um só lugar.</p>
        <div className="actions"><button onClick={login}>Acessar diário <Arrow/></button>
          <a href="#demonstracao">Ver demonstração <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <Notebook/>
    </div>
    <div className="features" id="recursos">
      {[
        ['M5 5h14v16H5z M9 3v4m6-4v4M8 11h8m-8 4h6','Chamada por planilha','Cole duas colunas ou importe um CSV. Confira a ordem antes de salvar.'],
        ['M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','Notas por foto','Recorte a coluna do caderno e revise cada sugestão. A foto fica no seu dispositivo.'],
        ['M4 20V10h4v10zM10 20V4h4v16zM16 20v-7h4v7z','Progresso da turma','Veja a média da avaliação e descubra quais turmas ainda têm notas a lançar.']
      ].map(([path,title,detail])=><article key={title}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>
        <h2>{title}</h2><p>{detail}</p>
      </article>)}
    </div>
    <div id="demonstracao" className="demo">
      <div><small>Demonstração · Dados fictícios</small><h2>O que falta lançar?</h2>
        <p>Filtre as turmas com pendências ou simule a nota necessária para atingir a meta anual.</p>
        <button onClick={simulate}>Simular média <Arrow/></button>
      </div>
      <Dashboard/>
    </div>
  </>
}
