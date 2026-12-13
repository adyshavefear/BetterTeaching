const assert=require('node:assert/strict')
const {mask,suggest,parseGrade}=require('./web/reader')
for(const s of ['11','-1','9.99','10,1','NaN']) assert.throws(()=>parseGrade(s))
assert.equal(parseGrade(''),null)
assert.equal(parseGrade('0'),0)
assert.equal(parseGrade('8,5'),8.5)
const image={width:40,height:40,data:new Uint8ClampedArray(6400).fill(255)}
assert.equal(mask(image),null)
for(let y=8;y<30;y++) for(let x=15;x<20;x++){
  const i=4*(y*40+x)
  image.data.fill(0,i,i+3)
}
const a=mask(image)
assert.ok(a)
assert.equal(suggest(a,[]),null)
assert.equal(suggest(a,[{mask:a,value:1}]),1)
assert.equal(suggest(a,[{mask:a,value:1},{mask:a,value:7}]),null)
