import Diary from "./Diary"
import {useEffect,useState,type FormEvent,type ReactNode} from 'react'

type Account={login:string,id:number,perfil:string,validade:string,suspensa:boolean,ativa:boolean,versao:number}
type Class={nome:string,ano:number,codigo:string}
const teachers='/admin/professores'

async function request(path:string, data?:object,method='POST'){
  const options:RequestInit={}
  if(data){
    const token=await requestToken()
    options.method=method
    options.headers={'X-CSRF-TOKEN':token,'Content-Type':data instanceof URLSearchParams?'application/x-www-form-urlencoded':'application/json'}
    options.body=data instanceof URLSearchParams?data:JSON.stringify(data)
  }
  const response=await fetch('/api/v1'+path,options)
  if(response.status===401 && path==='/conta')return null
  if(!response.ok)throw new Error(response.status===401?'Confira o usuário e a senha.':
    response.status===409?'Registro duplicado ou alterado em outra sessão. Atualize a página.':
    response.status===403?'Acesso indisponível. Confira a assinatura ou entre novamente.':
    'Não foi possível concluir. Confira os campos e tente novamente.')
  if(response.status===200)return response.json()
}
async function requestToken(){
  const response=await fetch('/api/v1/csrf')
  if(!response.ok)throw new Error('Não foi possível iniciar a sessão.')
  return (await response.json()).token
}

export default function Portal({simulator}:{simulator:ReactNode}){
  const [selected,setSelected]=useState<Class|null>(null)
  const [account,setAccount]=useState<Account|null>(null)
  const [users,setUsers]=useState<Account[]>([])
  const [classes,setClasses]=useState<Class[]>([])
  const [busy,setBusy]=useState(true)
  const [notice,setNotice]=useState('')
  const [showSimulator,setShowSimulator]=useState(false)
  const admin=account?.perfil==='ADMIN'

  async function refresh(){
    setUsers([]);setClasses([]);setSelected(null)
    const user=await request('/conta')
    setAccount(user)
    if(user?.perfil==='ADMIN')setUsers(await request(teachers))
    else if(user?.ativa)setClasses(await request('/turmas'))
  }
  async function act(action:()=>Promise<void>,success=''){
    setBusy(true);setNotice('')
    try{
      await action()
      await refresh()
      setNotice(success)
    }catch(error){
      setNotice(error instanceof TypeError?'Sem conexão com o servidor.':(error as Error).message)
      try{await refresh()}catch{setAccount(null)}
    }finally{setBusy(false)}
  }
  useEffect(()=>{void act(async()=>{})},[])
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=event.currentTarget
    const values=Object.fromEntries(new FormData(form))
    void act(async()=>{
      if(!account)await request('/login',new URLSearchParams(values as Record<string,string>))
      else if(admin)await request(teachers,values)
      else await request('/turmas',{...values,ano:Number(values.ano)})
      form.reset()
    },account?(admin?'Professor cadastrado.':'Turma cadastrada.'):'')
  }
  function change(event:FormEvent<HTMLFormElement>,user:Account){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    void act(()=>request(teachers+'/'+user.id,{validade:data.get('validade'),suspensa:data.has('suspensa'),versao:user.versao},'PUT'),'Assinatura atualizada.')
  }
  return <>
    <header><strong>BetterTeaching</strong><nav>
      <button className="link" onClick={()=>{setShowSimulator(!showSimulator);setNotice('')}} disabled={busy}>
        {showSimulator?'Voltar ao painel':'Simular média'}</button>
      {account&&<button disabled={busy} onClick={()=>void act(async()=>{
        await request('/logout',{});setAccount(null);setShowSimulator(false)
      })}>Sair</button>}
    </nav></header>
    <main>
      <div role="status">{notice || (busy?'Aguarde…':'')}</div>
      {showSimulator?simulator:<>
        <small>{account?account.login.toUpperCase():'ÁREA RESTRITA'}</small>
        <h1>{!account?'Acesse seu diário':admin?'Professores':selected?.nome??'Minhas turmas'}</h1>
        {!account?<form onSubmit={submit} className="login">
          <label>Usuário<input required name="username" autoComplete="username" maxLength={40}/></label>
          <label>Senha<input required name="password" type="password" autoComplete="current-password"/></label>
          <button disabled={busy}>Entrar</button>
        </form>:admin?<>
          <form onSubmit={submit}>
            <fieldset><legend>Novo professor</legend>
              <p>Use letras minúsculas e números no usuário. A senha deve ter pelo menos 12 caracteres.</p>
              <div className="inputs">
                <label>Usuário<input required name="login" pattern="[a-z0-9._\-]{3,40}" autoComplete="off"/></label>
                <label>Senha inicial<input required name="senha" type="password" minLength={12} maxLength={72} autoComplete="new-password"/></label>
                <label>Válida até<input required type="date" name="validade"/></label>
              </div>
              <button disabled={busy}>Cadastrar professor</button>
            </fieldset>
          </form>
          <h2>Assinaturas ({users.length})</h2>
          {users.map(user=><form key={user.id+'-'+user.versao} onSubmit={e=>change(e,user)}>
            <fieldset><legend>{user.login} · {user.suspensa?'Suspensa':user.ativa?'Ativa':'Vencida'}</legend>
              <div className="inputs">
                <label>Válida até<input required type="date" name="validade" defaultValue={user.validade}/></label>
                <label className="check"><input type="checkbox" name="suspensa" defaultChecked={user.suspensa}/> Suspender acesso</label>
              </div>
              <button disabled={busy}>Salvar assinatura</button>
            </fieldset>
          </form>)}
        </>:!account.ativa?<p>Assinatura {account.suspensa?'suspensa':'vencida'}. Procure o administrador para liberar o acesso.</p>:selected?<><button onClick={()=>setSelected(null)}>Voltar às turmas</button>
          <Diary code={selected.codigo} request={request}/></>:<>
          <p>Assinatura válida até {account.validade.split('-').reverse().join('/')}</p>
          <form onSubmit={submit}>
            <div className="inputs">
              <label>Nome da turma<input name="nome" required maxLength={60} placeholder="Ex. 8º A"/></label>
              <label>Ano letivo<input name="ano" type="number" min={1900} max={9999} required defaultValue={new Date().getFullYear()}/></label>
            </div>
            <button disabled={busy}>Criar turma</button>
          </form>
          {classes.length===0?<p>Nenhuma turma cadastrada.</p>:<ul>{classes.map(c=><li key={c.codigo}><button className="link" onClick={()=>{setNotice('');setSelected(c)}}>{c.nome} · {c.ano}</button></li>)}</ul>}
        </>}
        <footer>Ambiente de desenvolvimento · Use apenas dados fictícios.</footer>
      </>}
    </main>
  </>
}
