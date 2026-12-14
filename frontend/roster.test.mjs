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
