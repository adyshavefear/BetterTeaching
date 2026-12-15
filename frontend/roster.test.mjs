import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRoster} from './src/diary/roster.ts'

test('aceita CSV e planilha em ordem arbitrária',()=>{
  const expected=[{chamada:1,aluno:'A01'},{chamada:2,aluno:'A02'}]
  for(const sep of [';',',','\t']){
    const text=['\uFEFFchamada;codigo','2;A02','','01;A01'].join('\r\n').replaceAll(';',sep)
    assert.deepEqual(parseRoster(text,[]),expected)
  }
})

test('impede duplicidade, formato inválido e mais de 200 registros',()=>{
  for(const input of ['','0;F','-2;F','1;','A;F','1;F;G','1;F\n1;G','1;F\n2;F','2;X','3;B',
    Array.from({length:201},(_,i)=>(i+1)+';C'+i).join('\n')]){
    assert.throws(()=>parseRoster(input,[{chamada:2,aluno:'B'}]))
  }
})

import {performance,validateRoster,transfer} from './src/diary/performance.ts'
const sample={chamada:1,aluno:'A01',presencas:2,faltas:1,notas:[0,8,null,7,...Array(8).fill(null)]}
test('recuperação, média parcial, zeros e frequência',()=>{
  const a=performance(sample,7,6)
  assert.deepEqual(a.terms,[4,7,null,null])
  assert.equal(a.average,5.5)
  assert.equal(a.needed,8.5)
  assert.equal(a.recovery,6.5)
  assert.equal(a.risk,true)
  assert.equal(a.frequency,200/3)
  const empty=performance({...sample,notas:Array(12).fill(null),presencas:0,faltas:0},7,6)
  assert.equal(empty.average,null)
  assert.equal(empty.frequency,null)
  assert.equal(empty.risk,false)
  assert.equal(performance({...sample,notas:Array(12).fill(0)},7,6).recovery,12)
  assert.equal(performance({...sample,notas:Array(12).fill(7)},7,6).needed,null)
})
test('lote por código e posição preserva zero e rejeita divergências',async()=>{
  const turma={turma:'Turma A',bimestre:1,alunos:[{id_aluno:'A01',nome_oficial:'Exemplo'}]}
  const payload=await transfer(turma,[sample],1)
  assert.deepEqual(payload.notas,[[0,0,8,null]])
  assert.ok(!JSON.stringify(payload).includes('Exemplo'))
  await assert.rejects(transfer(turma,[sample],2))
  await assert.rejects(transfer(turma,[{...sample,chamada:2}],1))
  await assert.rejects(transfer(turma,[{...sample,aluno:'A02'}],1))
  assert.throws(()=>validateRoster({...turma,alunos:[...turma.alunos,...turma.alunos]}))
})
