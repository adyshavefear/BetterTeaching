// Compare whole grade cells. Ignore borders, ruled lines and bright paper.
function mask({data,width:w,height:h}){
  const ink=new Uint8Array(w*h)
  let x0=w,x1=0,y0=h,y1=0,total=0
  for(let y=Math.ceil(h*.08);y<h*.92;y++){
    const pixels=[]
    for(let x=Math.ceil(w*.06);x<w*.94;x++){
      const i=4*(y*w+x)
      if(data[i+3]>128 && (data[i]+data[i+1]*2+data[i+2])/4<132) pixels.push(x)
    }
    if(pixels.length>w*.72) continue
    for(const x of pixels){
      ink[y*w+x]=1
      x0=Math.min(x,x0); x1=Math.max(x,x1)
      y0=Math.min(y,y0); y1=Math.max(y,y1); total++
    }
  }
  if(total<Math.max(16,w*h*.009)||y1-y0<h*.24||x1<=x0) return null
  const bins=new Float32Array(32*20)
  for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++){
    if(ink[y*w+x]) bins[Math.floor((y-y0)*20/(y1-y0+1))*32+Math.floor((x-x0)*32/(x1-x0+1))]++
  }
  return {bins,ratio:(x1-x0)/(y1-y0)}
}
function compare(a,b){
  if(!a||!b||Math.abs(Math.log(a.ratio/b.ratio))>.22) return 0
  let dot=0,aa=0,bb=0
  for(let i=0;i<a.bins.length;i++){
    const x=a.bins[i],y=b.bins[i]
    dot+=x*y; aa+=x*x; bb+=y*y
  }
  return dot/Math.sqrt(aa*bb)
}
function suggest(cell,examples){
  const hits=new Set(examples.filter(e=>compare(e.mask,cell)>.84).map(e=>e.value))
  return hits.size===1?[...hits][0]:null
}
function parseGrade(s){
  s=s.trim()
  if(!s) return null
  if(!/^(?:[0-9]([.,][0-9])?|10([.,]0)?)$/.test(s)) throw Error('Use notas de 0 a 10 com até uma casa decimal.')
  return Number(s.replace(',','.'))
}
if(typeof module!=='undefined') module.exports={mask,suggest,parseGrade}
