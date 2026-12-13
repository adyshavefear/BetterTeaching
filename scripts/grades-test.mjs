import assert from 'node:assert/strict'
import {grade,average,needed,csv,parseList,score,bubble,scan,project} from '../web/tools.mjs'
assert.equal(grade('0'),0)
assert.equal(grade(''),null)
assert.throws(()=>grade('10,5'))
assert.equal(average([0,10,null]),5)
assert.equal(needed([6,7,8,null],7),7)
assert.equal(needed([0,0,0,null],7),28)
assert.equal(needed([10,10,10,null],7),0)
const rows=parseList('Nome;B1;B2;B3;B4\nJoão;8,5;;0;10')
assert.deepEqual(parseList(csv(rows)),rows)
assert.ok(csv(parseList('=A1;1;;;')).includes("'=A1"))
assert.throws(()=>score('ABC',['A','?','C']))
assert.deepEqual(score('ABC',['A','-','C']),{hits:2,value:6.7})
const width=1200,height=1650
for(const points of [[[100,300],[1100,300],[1100,1550],[100,1550]],[[155,260],[1060,317],[1110,1600],[70,1490]]]){
 const data=new Uint8ClampedArray(width*height*4).fill(255)
 const draw=project(points)
 const answers='ABCDEABCDEABCDEABCDE'.split('')
 answers[3]='AE';answers[18]=''
 answers.forEach((a,i)=>{
  for(const ch of a){
   const [x,y]=draw(...bubble(i,'ABCDE'.indexOf(ch))).map(Math.round)
   for(let dx=-17;dx<=17;dx++)for(let dy=-17;dy<=17;dy++)
     if(dx*dx+dy*dy<=289)data.fill(0,4*((y+dy)*width+x+dx),4*((y+dy)*width+x+dx)+3)
  }
 })
 assert.deepEqual(scan({width,height,data},points,20),answers.map(x=>x.length===1?x:'?'))
}
assert.throws(()=>project(Array(4).fill([1,1])))
console.log('OK: CSV, médias, simulação, correção, 40 questões sintéticas e cantos inválidos')
import {alignTerm} from '../web/tools.mjs'
assert.deepEqual(alignTerm(rows,[{nome_oficial:'João'}],3),[0])
assert.throws(()=>alignTerm(rows,[{nome_oficial:'Ana'}],3))
assert.throws(()=>alignTerm(rows,[{nome_oficial:'João'}],2))
assert.throws(()=>alignTerm([...rows,...rows],[{nome_oficial:'João'},{nome_oficial:'João'}],1))
