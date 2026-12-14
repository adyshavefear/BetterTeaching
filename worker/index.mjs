const policy="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'self' https://chatgpt.com"
function send(body,status=200,type='text/html'){
  return new Response(body,{status,headers:{'content-type':type+'; charset=utf-8','cache-control':'private, no-store','content-security-policy':policy,'x-content-type-options':'nosniff','referrer-policy':'same-origin'}})
}
const redirect=location=>new Response(null,{status:303,headers:{location,'cache-control':'no-store'}})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const signIn='/signin-with-chatgpt?return_to=%2Fconta'
const signOut='/signout-with-chatgpt?return_to=%2F'
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date())
const date=s=>s?s.split('-').reverse().join('/'):'Sem vigência'
const active=t=>!!t&&!t.suspended&&t.valid_until>=day()
const state=t=>t.suspended?'Suspensa':active(t)?'Ativa':t.valid_until?'Vencida':'Aguardando ativação'
function nextMonth(s){
  const d=new Date((s>=day()?s:day())+'T00:00:00Z')
  const n=d.getUTCDate()
  d.setUTCMonth(d.getUTCMonth()+2,0)
  d.setUTCDate(Math.min(n,d.getUTCDate()))
  return d.toISOString().slice(0,10)
}
async function handle(req,env){
  const url=new URL(req.url), path=url.pathname, h=req.headers
  const uid=h.get('oai-authenticated-user-id'), email=h.get('oai-authenticated-user-email')
  const signed=!!(uid&&email)
  const admin=signed&&!!env.ADMIN_EMAIL&&email.toLowerCase()===env.ADMIN_EMAIL.toLowerCase()
  const post=req.method==='POST'
  if(!post&&req.method!=='GET')return send('Método inválido',405)
  if(post&&(h.get('origin')!==url.origin||!h.get('content-type')?.startsWith('application/x-www-form-urlencoded')))return send('Origem inválida',403)
  const nav='<header><a class="logo" href="/">BetterTeaching</a><nav>'+(signed?'<a href="/conta">Minhas turmas</a>'+(admin?'<a href="/admin">Administração</a>':'')+'<a target="_top" href="'+signOut+'">Sair</a>':'<a target="_top" href="/entrar">Entrar</a>')+'</nav></header>'
  const page=(title,body,status=200)=>send('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · BetterTeaching</title><link rel="stylesheet" href="/style.css">'+nav+'<main class="account"><small>BetterTeaching · Piloto privado</small><h1>'+title+'</h1>'+body+'</main><footer><a href="/#privacidade">Privacidade</a> · <a href="/#termos">Termos</a></footer></html>',status)
  const error=(message,status=400)=>page('Não foi possível continuar','<p>'+message+'</p><a class="btn" href="/conta">Voltar à conta</a>',status)
  const panel=(id,title)=>send(assets['panel.html'].replace('CLASS_ID',id).replace('CLASS_TITLE',()=>esc(title)))
  if(!post&&path==='/demonstracao')return panel('demo','Matemática · 8º A')
  if(!post&&['/panel.css','/panel.mjs','/excel.mjs','/tools.mjs','/style.css','/reader.js','/app.js'].includes(path))return send(assets[path.slice(1)],200,path.endsWith('css')?'text/css':'text/javascript')
  if(!post&&path==='/')return send(assets['index.html'].replace('id="roster"','id="roster" disabled').replace('<label class="btn">Abrir lista','<label hidden class="btn">Abrir lista'))
  if(!post&&path==='/entrar')return page('Entrar no diário','<p>Use sua conta pessoal do ChatGPT. O BetterTeaching não recebe sua senha. Cada professor acessa apenas as próprias turmas.</p><a class="btn" target="_top" href="'+(signed?'/conta':signIn)+'">'+(signed?'Continuar para minhas turmas':'Entrar com ChatGPT')+'</a><p>Após o primeiro acesso, informe seu código ao administrador para a ativação manual.</p>')
  if(!signed)return path==='/conta'&&!post?redirect('/entrar'):send('Login necessário',401)
  if(path.startsWith('/admin')&&!admin)return send('Acesso restrito',403)
  const sql=(q,...v)=>env.DB.prepare(q).bind(...v)
  const form=post?new URLSearchParams(await req.text()):null
  if(!post&&path==='/admin'){
    const {results}=await sql('SELECT code,valid_until,suspended,version FROM teachers WHERE uid<>? ORDER BY rowid DESC',uid).all()
    return page('Assinaturas','<p>Peça o código da conta ao professor. Confirme o pagamento fora do site antes de renovar. Uma renovação adiciona um mês à validade vigente ou à data de hoje e reativa o acesso. O vencimento ocorre ao fim do dia indicado, no horário de Brasília.</p><p>Contas de professores · '+results.length+'</p>'+results.map(t=>'<article><h3>'+esc(t.code)+'</h3><p>'+state(t)+' · '+date(t.valid_until)+'</p><form method="post" action="/admin/alterar"><input type="hidden" name="code" value="'+esc(t.code)+'"><input type="hidden" name="version" value="'+t.version+'"><button name="act" value="renew">Confirmar pagamento e renovar 1 mês</button> '+(t.suspended?(t.valid_until>=day()?'<button class="plain" name="act" value="resume">Reativar sem renovar</button>':''):'<button class="clear" name="act" value="pause">Suspender acesso</button>')+'</form></article>').join('')+(results.length?'':'<p>Os professores aparecerão aqui quando criarem a conta.</p>'))
  }
  if(post&&path==='/admin/alterar'){
    const t=await sql('SELECT * FROM teachers WHERE code=?',form.get('code')||'').first()
    const act=form.get('act')
    if(!t||t.uid===uid||String(t.version)!==form.get('version')||!['renew','pause','resume'].includes(act))return error('Atualize o painel antes de tentar novamente.',409)
    const end=act==='renew'?nextMonth(t.valid_until):t.valid_until
    const r=await sql('UPDATE teachers SET valid_until=?,suspended=?,version=version+1 WHERE code=? AND version=?',end,act==='pause'?1:0,t.code,t.version).run()
    return r.meta.changes?redirect('/admin'):error('A assinatura já foi alterada.',409)
  }
  if(post&&path==='/registrar'){
    await sql('INSERT INTO teachers(uid,code) VALUES(?,?) ON CONFLICT(uid) DO NOTHING',uid,crypto.randomUUID().slice(0,13).toUpperCase()).run()
    return redirect('/conta')
  }
  const t=await sql('SELECT * FROM teachers WHERE uid=?',uid).first()
  const allowed=admin||active(t)
  if(!post&&path==='/conta'){
    let info=admin?'<a class="btn dark" href="/admin">Administrar assinaturas</a>':''
    if(!t)return page('Minha conta',info+'<p>Conectado como '+esc(email)+'. Para salvar nomes de turmas, crie seu perfil. Não inclua nomes de alunos. Leia a <a href="/#privacidade">política de privacidade</a>.</p><form method="post" action="/registrar"><button>Criar perfil de professor</button></form>')
    info+=admin?'<p>Administrador · acesso de teste</p>':'<p>Código da conta <b>'+t.code+'</b> · '+state(t)+' · '+date(t.valid_until)+'</p>'
    if(!allowed)return page('Minha assinatura',info+'<p>Informe o código ao administrador pelo canal combinado para confirmar o pagamento. Acesso ao diário indisponível.</p>')
    const {results}=await sql('SELECT id,title,archived FROM classes WHERE owner=? ORDER BY title',uid).all()
    const open=results.filter(c=>!c.archived)
    const archived=results.filter(c=>c.archived)
    const cards=open.map(c=>`<article><h3>${esc(c.title)}</h3>
      <a class="btn" href="/painel?id=${c.id}">Abrir painel</a>
      <a href="/diario?id=${c.id}#mesa">Caderno</a>
      <a href="/remover?id=${c.id}">Arquivar</a></article>`).join('')
    const history=archived.map(c=>`<article><h3>${esc(c.title)}</h3>
      <form method="post" action="/restaurar?id=${c.id}"><button>Restaurar turma</button></form>
      <a href="/remover?id=${c.id}">Excluir definitivamente</a></article>`).join('')
    return page('Minhas turmas',info+`
      <a href="/demonstracao">Experimentar o painel com uma turma fictícia →</a>
      <p>Use só um apelido, como 8º A · Matemática. Abra os arquivos do seu dispositivo a cada sessão.</p>
      <form method="post" action="/turmas"><label>Nome da turma <input required maxlength="60" name="title" autocomplete="off"></label> <button>Adicionar turma</button></form>
      ${cards}${history?'<h2>Turmas arquivadas</h2>'+history:''}`)

  }
  if(!allowed||!t)return error('Assinatura indisponível ou perfil não criado.',403)
  if(post&&path==='/turmas'){
    const title=(form.get('title')||'').trim()
    if(!title||title.length>60)return error('Use um nome de até 60 caracteres.')
    const r=await sql('INSERT OR IGNORE INTO classes(id,owner,title) VALUES(?,?,?)',crypto.randomUUID(),uid,title).run()
    return r.meta.changes?redirect('/conta'):error('Já existe uma turma com este nome. Confira também as turmas arquivadas.',409)
  }
  const id=url.searchParams.get('id')||''
  const c=await sql('SELECT title,archived FROM classes WHERE owner=? AND id=?',uid,id).first()
  if(!c)return error('Turma não encontrada.',404)
  if(path==='/restaurar'&&post&&c.archived){
    await sql('UPDATE classes SET archived=0 WHERE owner=? AND id=? AND archived=1',uid,id).run()
    return redirect('/conta')
  }
  if(path==='/remover'){
    if(!c.archived){
      if(!post)return page('Arquivar turma',`<p>Arquivar ${esc(c.title)}? A turma ficará indisponível até ser restaurada. O identificador das cópias será preservado.</p>
        <form method="post"><button name="action" value="archive">Arquivar turma</button> <a href="/conta">Cancelar</a></form>`)
      if(form.get('action')!=='archive')return error('Confirme o arquivamento.',409)
      await sql('UPDATE classes SET archived=1 WHERE owner=? AND id=?',uid,id).run()
    }else{
      if(!post)return page('Excluir definitivamente',`<p>Excluir ${esc(c.title)}? Você não poderá mais abrir as cópias .bt desta turma no painel, mesmo se recriar o mesmo nome. Os arquivos locais não serão apagados. Para preservar o acesso, mantenha a turma arquivada.</p>
        <form method="post"><label>Digite EXCLUIR <input name="confirm" required autocomplete="off" pattern="EXCLUIR"></label>
        <button name="action" value="delete">Excluir definitivamente</button> <a href="/conta">Cancelar</a></form>`)
      if(form.get('action')!=='delete'||form.get('confirm')!=='EXCLUIR')return error('Exclusão não confirmada.',409)
      await sql('DELETE FROM classes WHERE owner=? AND id=? AND archived=1',uid,id).run()
    }
    return redirect('/conta')
  }
  if(c.archived)return error('Turma arquivada. Restaure-a em Minhas turmas.',409)
  if(!post&&path==='/painel')return panel(id,c.title)
  if(!post&&path==='/verificar')return send('ok',200,'text/plain')
  if(!post&&path==='/diario')return send(assets['index.html'].replace(/<header>.*?<\/header>/s,nav).replace('Diário de notas</h2>',()=>esc(c.title)+'</h2><a href="/painel?id='+id+'">Voltar ao painel</a>').replace('id="roster"','id="roster" data-authorized="yes"'))
  return send('Página não encontrada',404)
}
export default {async fetch(req,env){
  try{return await handle(req,env)}catch{return send('Serviço temporariamente indisponível',503)}
}}
