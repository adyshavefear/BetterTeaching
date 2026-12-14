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

// Thin strokes on a shadowed page. The left edge is below the old global threshold.
function cell(pen,weight,mark=true){
  const data=new Uint8ClampedArray(80*60*4)
  for(let y=0;y<60;y++)for(let x=0;x<80;x++){
    const dark=mark&&((y>=12&&y<12+weight&&x>24&&x<53)||(y>=12&&y<48&&Math.abs(x-52+(y-12)*.6)<weight/2))
    const v=dark?pen:Math.min(250,96+2*x)
    data.set([v,v,v,255],4*(y*80+x))
  }
  return mask({data,width:80,height:60})
}
assert.equal(cell(40,4,false),null)
assert.equal(suggest(cell(72,5),[{mask:cell(24,4),value:7}]),7)
assert.equal(suggest(cell(60,4),[{mask:cell(30,4),value:7},{mask:cell(30,5),value:1}]),null)
console.log('OK: sombra, espessura da caneta e sugestões ambíguas')
