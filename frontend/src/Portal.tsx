import {Security,Renewal} from './Security'
import Arrow from "./Arrow"
import fontLicense from "./fontes.txt?url"
import Diary from "./Diary"
import Home,{Brand} from './Home'
import Dashboard,{Totals,type Classroom as Class} from './Dashboard'
import {useRef,useEffect,useState,type FormEvent,type ReactNode} from 'react'

type Account={login:string,id:number,perfil:string,validade:string,suspensa:boolean,ativa:boolean,versao:number}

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
  if(response.status===401 && path!=='/login'){
    window.dispatchEvent(new Event('bt-session-ended'))
    if(path==='/conta')return null
    throw new Error('Sessão encerrada. Entre novamente.')
  }
  if(!response.ok)throw new Error(response.status===429?'Muitas tentativas. Aguarde um minuto.':
    response.status===400 && (path.includes('/conta/')||path==='/recuperar')?'Confira o usuário, o código ou a senha informada.':
    response.status===401?'Confira o usuário e a senha.':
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
  const dialog=useRef<HTMLDialogElement>(null)
  const menuButton=useRef<HTMLButtonElement>(null)
  const [recover,setRecover]=useState(false)
  const [security,setSecurity]=useState(false)
  const [menu,setMenu]=useState(false)
  const [term,setTerm]=useState('1')
  const [exam,setExam]=useState('1')
  const admin=account?.perfil==='ADMIN'

  useEffect(()=>{
    function clearSession(){
      setAccount(null);setSelected(null);setUsers([]);setClasses([])
      setSecurity(false);setMenu(false);setShowSimulator(false)
    }
    function restorePage(event:PageTransitionEvent){
      if(event.persisted){clearSession();window.location.reload()}
    }
    window.addEventListener('bt-session-ended',clearSession)
    window.addEventListener('pageshow',restorePage)
    return ()=>{
      window.removeEventListener('bt-session-ended',clearSession)
      window.removeEventListener('pageshow',restorePage)
    }
  },[])

  async function refresh(){
    setUsers([]);setClasses([]);setSelected(null)
    const user=await request('/conta')
    setAccount(user)
    if(user?.perfil==='ADMIN')setUsers(await request(teachers))
    else if(user?.ativa)setClasses(await request('/turmas?bimestre='+term+'&avaliacao='+exam))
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
  useEffect(()=>{void act(async()=>{})},[term,exam])
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=event.currentTarget
    const values=Object.fromEntries(new FormData(form))
    void act(async()=>{
      if(!account){await request('/login',new URLSearchParams(values as Record<string,string>));setShowSimulator(false)}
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
  function login(){setMenu(false);setRecover(false);setNotice('');dialog.current?.showModal()}
  function simulate(){
    setMenu(false);setNotice('');setShowSimulator(!showSimulator);window.scrollTo(0,0)
  }
  const landing=!account&&!showSimulator
  const message=<div role="status">{notice || (busy?'Aguarde…':'')}</div>
  return <>
    <a className="skip" href="#principal">Ir ao conteúdo</a>
    <header onKeyDown={e=>{if(e.key==='Escape'&&menu){setMenu(false);menuButton.current?.focus()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false)}}>
      <Brand/>
      <button ref={menuButton} className="menu" aria-expanded={menu} aria-controls="main-nav" onClick={()=>setMenu(!menu)}>{menu?'Fechar':'Menu'}</button>
      <nav id="main-nav" aria-label="Principal" className={menu?'expanded':''}>
        {landing&&<>
          <a href="#demonstracao" onClick={()=>setMenu(false)}>Demonstração</a>
          <a href="#recursos" onClick={()=>setMenu(false)}>Recursos</a>
        </>}
        {account&&<button className="link" onClick={()=>{setSecurity(true);setMenu(false)}}>Minha conta</button>}
        <button className="link" onClick={simulate} disabled={busy}>
          {showSimulator?(account?'Voltar ao painel':'Voltar ao início'):'Simular média'}</button>
      </nav>
      <div className="actions">

        {account?<button disabled={busy} onClick={()=>void act(async()=>{
          await request('/logout',{});setAccount(null);setShowSimulator(false);setMenu(false)
        })}>Sair</button>:<button onClick={login} disabled={busy}>Entrar <Arrow/></button>}
      </div>
    </header>
    <main id="principal" className={landing?'home':'workspace'}>
      {account&&security&&<AccountDialog close={()=>setSecurity(false)} done={()=>{
        setSecurity(false);setAccount(null);setSelected(null);setUsers([]);setClasses([]);setShowSimulator(false)
        setNotice('Senha alterada. Entre novamente e gere um código de recuperação.')
      }}/>}
      {!account&&<dialog ref={dialog} aria-labelledby="loginTitle" onClose={()=>setNotice('')}>
        <Brand/>
        <div className="row"><h2 id="loginTitle">{recover?'Recuperar acesso':'Acesse seu diário'}</h2>
          <button className="link" aria-label="Fechar login" onClick={()=>dialog.current?.close()}>×</button>
        </div>
        {recover?<Security request={request} recover done={()=>{setRecover(false);setNotice('Senha atualizada. Entre com a nova senha.')}}/>:<form onSubmit={submit} className="login">
          {message}
          <label>Usuário<input required name="username" autoComplete="username" maxLength={40}/></label>
          <label>Senha<input required name="password" type="password" autoComplete="current-password"/></label>
          <button disabled={busy}>Entrar</button>
        </form>}
        <button className="link" onClick={()=>{setRecover(!recover);setNotice('')}}>{recover?'Voltar ao login':'Esqueci minha senha'}</button>
        <p>Ambiente de desenvolvimento. Use apenas dados fictícios.</p>
      </dialog>}
      {account&&message}
      {!account&&!dialog.current?.open&&notice&&<p role="alert">{notice}</p>}
      <div hidden={showSimulator}>
      {!account?<Home login={login} simulate={simulate}/>:<>
        <small>{admin?'Administração':'Área do professor'} · {account.login}</small>
        <h1>{admin?'Professores':selected?.nome??'Minhas turmas'}</h1>
        {admin?<>
          <Totals items={['Ativas','Suspensas','Vencidas'].map((label,index)=>[label,users.filter(u=>(u.suspensa?1:u.ativa?0:2)===index).length])}/>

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
          {users.map(user=><div key={user.id+'-'+user.versao}><form onSubmit={e=>change(e,user)}>
            <fieldset><legend>{user.login} · {user.suspensa?'Suspensa':user.ativa?'Ativa':'Vencida'}</legend>
              <div className="inputs">
                <label>Válida até<input required type="date" name="validade" defaultValue={user.validade}/></label>
                <label className="check"><input type="checkbox" name="suspensa" defaultChecked={user.suspensa}/> Suspender acesso</label>
              </div>
              <button disabled={busy}>Salvar assinatura</button>
            </fieldset>
          </form>
          <Renewal request={request} id={user.id} version={user.versao}
            done={()=>void act(async()=>{},'Mensalidade registrada e validade atualizada.')}/>
          </div>)}
        </>:!account.ativa?<p>Assinatura {account.suspensa?'suspensa':'vencida'}. Procure o administrador para liberar o acesso.</p>:selected?<><button onClick={()=>void act(async()=>{})}>Voltar às turmas</button>
          <Diary title={selected.nome+' · '+selected.ano} initialTerm={term} initialExam={exam} code={selected.codigo} request={request}/></>:<>
          <p>Assinatura válida até {account.validade.split('-').reverse().join('/')}</p>
          <fieldset disabled={busy} className="filters">
            <label>Bimestre<select value={term} onChange={e=>setTerm(e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
            <label>Avaliação<select value={exam} onChange={e=>setExam(e.target.value)}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
          </fieldset>
          <Dashboard classes={classes} open={c=>{setNotice('');setSelected(c);window.scrollTo(0,0)}}/>
          <form onSubmit={submit}>
            <h2>Nova turma</h2>
            <div className="inputs">
              <label>Nome da turma<input name="nome" required maxLength={60} placeholder="Ex. 8º A"/></label>
              <label>Ano letivo<input name="ano" type="number" min={1900} max={9999} required defaultValue={new Date().getFullYear()}/></label>
            </div>
            <button disabled={busy}>Criar turma</button>
          </form>
        </>}
      </>}
      </div>
      {showSimulator&&simulator}
      <footer><Brand/><a href={fontLicense}>Licenças das fontes</a><span>Ambiente de desenvolvimento · Use apenas dados fictícios.</span></footer>
    </main>
  </>
}

function AccountDialog({close,done}:{close:()=>void,done:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  useEffect(()=>{modal.current?.showModal()},[])
  return <dialog ref={modal} onClose={close} aria-labelledby="accountTitle">
    <div className="row"><h2 id="accountTitle">Minha conta</h2>
      <button className="link" aria-label="Fechar conta" onClick={()=>modal.current?.close()}>×</button></div>
    <Security request={request} done={done}/>
  </dialog>
}
