import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_accounts.sql','utf8'))
db.exec(readFileSync('drizzle/0001_archive.sql','utf8'))
const env={ADMIN_EMAIL:'owner@example.org',DB:{prepare(q){
 const st=db.prepare(q)
 return {bind(...params){return {first:()=>st.get(...params),all:()=>({results:st.all(...params)}),run:()=>({meta:st.run(...params)})}}}
}}}
async function check(user,path,status,data){
 const headers=user?{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.org'}:{}
 if(data)headers.origin='https://example.org'
 const res=await worker.fetch(new Request('https://example.org'+path,{headers,method:data?'POST':'GET',body:data?new URLSearchParams(data):undefined}),env)
 assert.equal(res.status,status,user+' '+path)
 if(res.status!==303){
   const directives=res.headers.get('content-security-policy').split(';').map(d=>d.trim())
   assert.deepEqual(directives.filter(d=>d.startsWith('frame-ancestors')),["frame-ancestors 'self' https://chatgpt.com"])
   assert.ok(directives.includes("form-action 'self'"))
   assert.equal(res.headers.has('x-frame-options'),false)
 }
 return res.text()
}
assert.match(await check('','/',200), /target="_top" href="\/entrar"/)
assert.ok((await check('','/entrar',200)).includes('target="_top" href="/signin-with-chatgpt?return_to=%2Fconta"'))
assert.ok((await check('a','/entrar',200)).includes('target="_top" href="/conta"'))
const foreign=await worker.fetch(new Request('https://example.org/registrar',{
 method:'POST',headers:{origin:'https://other.example','oai-authenticated-user-id':'a','oai-authenticated-user-email':'a@example.org'},body:new URLSearchParams()
}),env)
assert.equal(foreign.status,403)
await check('','/admin',401)
await check('','/painel',401)
assert.ok((await check('','/demonstracao',200)).includes('Matemática'))
for(const path of ['/panel.css','/panel.mjs','/tools.mjs','/excel.mjs'])await check('',path,200)
await check('','/entrar',200)
await check('a','/admin',403)
await check('a','/admin/alterar',403,{act:'renew'})
for(const user of ['a','b']){
 await check(user,'/registrar',303,{})
 await check(user,'/turmas',403,{title:'A'})
 const {code}=db.prepare('SELECT code FROM teachers WHERE uid=?').get(user)
 await check('owner','/admin/alterar',303,{act:'renew',code,version:0})
 await check('owner','/admin/alterar',409,{act:'renew',code,version:0})
 await check(user,'/turmas',303,{title:'Sala '+user})
}
const id=db.prepare("SELECT id FROM classes WHERE owner='a'").get().id
const {code}=db.prepare("SELECT code FROM teachers WHERE uid='a'").get()
assert.ok((await check('owner','/admin',200)).includes(code))
assert.ok(!(await check('b','/conta',200)).includes('Sala a'))
for(const p of ['/diario','/verificar','/remover','/painel']){
 await check('b',p+'?id='+id,404)
 await check('a',p+'?id='+id,200)
}
await check('b','/remover?id='+id,404,{})
await check('owner','/admin/alterar',303,{act:'pause',code,version:1})
await check('a','/verificar?id='+id,403)
await check('a','/diario?id='+id,403)
await check('a','/painel?id='+id,403)
await check('owner','/admin/alterar',303,{act:'resume',code,version:2})
await check('a','/verificar?id='+id,200)
await check('a','/remover?id='+id,409,{})
await check('a','/remover?id='+id,303,{action:'archive'})
await check('a','/remover?id='+id,409,{action:'archive'})
await check('b','/restaurar?id='+id,404,{})
for(const path of ['/verificar','/diario','/painel'])await check('a',path+'?id='+id,409)
assert.ok((await check('a','/conta',200)).includes('Restaurar turma'))
await check('a','/remover?id='+id,409,{action:'delete'})
await check('a','/restaurar?id='+id,303,{})
await check('a','/painel?id='+id,200)
const idB=db.prepare("SELECT id FROM classes WHERE owner='b'").get().id
await check('b','/remover?id='+idB,303,{action:'archive'})
await check('b','/remover?id='+idB,303,{action:'delete',confirm:'EXCLUIR'})
await check('b','/painel?id='+idB,404)
db.exec("UPDATE teachers SET valid_until='2020-01-01'")
await check('a','/diario?id='+id,403)
await check('a','/painel?id='+id,403)
console.log('OK: perfis, turmas isoladas, vencimento, suspensão, reativação e renovação duplicada')
