import {useState,type FormEvent} from 'react'
type Request=(path:string,data?:object)=>Promise<any>
type Props={request:Request,done:()=>void}
function NewPassword(){
  return <>
    <p>Use pelo menos 12 caracteres e no máximo 72 bytes. Depois da troca, gere outro código de recuperação.</p>
    <label>Nova senha<input type="password" minLength={12} maxLength={72} name="nova" autoComplete="new-password" required/></label>
    <label>Confirmar nova senha<input type="password" name="repetir" autoComplete="new-password" required/></label>
  </>
}
export function Security({request,done,recover=false}:Props & {recover?:boolean}){
  const [mode,setMode]=useState(recover?'recuperar':'codigo')
  const [code,setCode]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=event.currentTarget
    const {login,codigo,atual,nova,repetir}=Object.fromEntries(new FormData(form))
    if(nova!==repetir){setError('As senhas não coincidem.');return}
    setBusy(true);setError('');setCode('')
    try{
      if(mode==='codigo'){
        const result=await request('/conta/codigo',{atual})
        setCode(result.codigo)
      }else{
        if(recover)await request('/recuperar',{login,codigo,nova})
        else await request('/conta/senha',{atual,nova})
        done()
      }
      form.reset()
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <form className="security" onSubmit={submit}>
    {!recover&&<div className="tabs">{['codigo','senha'].map((m,i)=><button type="button" key={m} disabled={busy}
      aria-pressed={mode===m} onClick={()=>{setMode(m);setCode('');setError('')}}>{i?'Alterar senha':'Código de recuperação'}</button>)}</div>}
    {recover?<>
      <label>Usuário<input required name="login" autoComplete="username"/></label>
      <label>Código de uso único<input required name="codigo" autoComplete="off" spellCheck={false} maxLength={32}/></label>
    </>:<label>Senha atual<input type="password" required name="atual" autoComplete="current-password"/></label>}
    {mode==='codigo'?<p>Guarde o código fora deste dispositivo. Gerar um novo invalida o anterior. Ele só aparece nesta tela.</p>:<NewPassword/>}
    <button disabled={busy}>{mode==='codigo'?'Gerar código':'Salvar nova senha'}</button>
    {code&&<div role="status">Código de recuperação <code>{code}</code></div>}
    <div role="alert">{error}</div>
  </form>
}
export function Renewal({request,id,version,done}:{request:Request,id:number,version:number,done:()=>void}){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function renew(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    const referencia=new FormData(e.currentTarget).get('referencia')
    setBusy(true);setError('')
    try{
      await request('/admin/professores/'+id+'/renovar',{referencia,versao:version})
      done()
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <details className="tool">
    <summary>Registrar mensalidade</summary>
    <form onSubmit={renew}>
      <p>Após a conferência externa, registre uma referência única de 6 a 64 caracteres. Use letras, números, hífen ou sublinhado. Não inclua dados bancários.</p>
      <label>Referência<input name="referencia" required pattern="[a-zA-Z0-9_\-]{6,64}"/></label>
      <label className="check"><input type="checkbox" required/>Confirmei o recebimento e quero reativar o acesso por mais um mês.</label>
      <button disabled={busy}>Registrar e renovar</button>
      <div role="alert">{error}</div>
    </form>
  </details>
}
