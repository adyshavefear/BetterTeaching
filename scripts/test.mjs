import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_accounts.sql','utf8'))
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
await check('','/',200)
await check('','/admin',401)
await check('','/painel',401)
assert.ok((await check('','/demonstracao',200)).includes('Matemática'))
for(const path of ['/panel.css','/panel.mjs','/tools.mjs'])await check('',path,200)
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
db.exec("UPDATE teachers SET valid_until='2020-01-01'")
await check('a','/diario?id='+id,403)
await check('a','/painel?id='+id,403)
console.log('OK: perfis, turmas isoladas, vencimento, suspensão, reativação e renovação duplicada')
