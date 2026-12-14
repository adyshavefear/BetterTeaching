import Portal from "./Portal"
import {useEffect, useState, type FormEvent} from 'react'
import {createRoot} from 'react-dom/client'
import './style.css'

type Projection = {media:number|null, necessaria:number|null, pendentes:number}
const format = (grade:number|null) => grade == null ? '—' : grade.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2})

function Simulator() {
  const [online,setOnline] = useState<boolean|null>(null)
  const [output,setOutput] = useState<Projection|null>(null)
  const [pending,setPending] = useState(false)
  const [message,setMessage] = useState('')
  useEffect(()=>{
    fetch('/api/v1/status').then(async r=>setOnline(r.ok && (await r.json()).ready===true)).catch(()=>setOnline(false))
  },[])

  async function simulate(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    const notas=data.getAll('nota').map(s=>s===''?null:Number(s))
    const meta=Number(data.get('meta'))
    setPending(true);setMessage('');setOutput(null)
    try {
      const response=await fetch('/api/v1/medias/simular',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({notas,meta})
      })
      if(response.status===400){setMessage('Confira os quatro bimestres e a meta.');return}
      if(!response.ok)throw Error()
      setOutput(await response.json())
      setOnline(true)
    } catch {
      setOnline(false)
      setMessage('Inicie a API local e tente de novo.')
    } finally {setPending(false)}
  }
  return <>
    <div className="status"><span>{online===null?'Conectando…':online?'● API disponível':'○ API indisponível'}</span></div>
    <div>
      <small>ÁREA DO PROFESSOR　/　VERSÃO 2.0 EM DESENVOLVIMENTO</small>
      <h1>Quanto falta para a meta?</h1>
      <p>Simule quatro bimestres de mesmo peso. Deixe em branco as notas pendentes. Zero conta como nota.</p>
      <form onSubmit={simulate} onChange={()=>{setOutput(null);setMessage('')}}>
        <fieldset disabled={pending}>
          <legend>Notas de 0 a 10</legend>
          <div className="inputs">
            {[6,7,8,''].map((n,i)=><label key={i}>{i+1}º bimestre<input name="nota" type="number" min="0" max="10" step="0.1" placeholder="—" defaultValue={n}/></label>)}
            <label>Meta anual<input name="meta" type="number" min="0.1" max="10" step="0.1" defaultValue={7} required/></label>
          </div>
          <button>{pending?'Calculando…':'Simular média →'}</button>
        </fieldset>
      </form>
      <div role="status">{message}{output&&<section>
        <div>Média atual<b>{format(output.media)}</b></div>
        <div>{output.pendentes?'Média necessária nos períodos restantes':'Resultado anual'}
          <b>{output.necessaria===null?format(output.media):output.necessaria>10?'Acima de 10':format(output.necessaria)}</b>
        </div>
      </section>}</div>
      <footer>Use valores fictícios. A simulação não grava notas nem altera o diário.</footer>
    </div>
  </>
}
createRoot(document.getElementById('root')!).render(<Portal simulator={<Simulator/>} />)
