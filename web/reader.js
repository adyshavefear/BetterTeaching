// Compare whole grade cells. Ignore borders, ruled lines and bright paper.
function mask({data,width:w,height:h}){
  // Estimate paper brightness locally. A column may be darker than its neighbours.
  const ink=new Uint8Array(w*h),gray=new Uint8Array(w*h)
  const pitch=w+1, integral=new Float64Array(pitch*(h+1))
  for(let y=0;y<h;y++){
    let sum=0
    for(let x=0;x<w;x++){
      const i=y*w+x,k=4*i
      gray[i]=data[k+3]<128?255:(data[k]+2*data[k+1]+data[k+2])/4
      sum+=gray[i]
      integral[(y+1)*pitch+x+1]=integral[y*pitch+x+1]+sum
    }
  }
  const radius=Math.max(5,Math.round(Math.min(w,h)/5))
  function dark(x,y){
    const l=Math.max(0,x-radius),r=Math.min(w,x+radius+1)
    const a=Math.max(0,y-radius),b=Math.min(h,y+radius+1)
    const area=integral[b*pitch+r]-integral[b*pitch+l]-integral[a*pitch+r]+integral[a*pitch+l]
    const light=area/((r-l)*(b-a))
    return gray[y*w+x]<Math.min(184,light-Math.max(24,light*.19))
  }
  let x0=w,x1=0,y0=h,y1=0,total=0
  for(let y=Math.ceil(h*.08);y<h*.92;y++){
    const pixels=[]
    for(let x=Math.ceil(w*.06);x<w*.94;x++){
      if(dark(x,y)) pixels.push(x)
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
  // Smooth by one bin to tolerate slight changes in pen width and position.
  const smooth=new Float32Array(bins.length)
  for(let k=0;k<bins.length;k++){
    smooth[k]=4*bins[k]+(k%32?bins[k-1]:0)+(k%32<31?bins[k+1]:0)+(bins[k-32]||0)+(bins[k+32]||0)
  }
  return {bins:smooth,ratio:(x1-x0)/(y1-y0)}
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
  if(!cell)return null
  const scores=new Map()
  for(const e of examples)scores.set(e.value,Math.max(scores.get(e.value)||0,compare(e.mask,cell)))
  const sorted=[...scores].sort((a,b)=>b[1]-a[1])
  if(!sorted.length||sorted[0][1]<.90)return null
  if(sorted[1]&&(sorted[1][1]>=.90||sorted[0][1]-sorted[1][1]<.07))return null
  return sorted[0][0]
}
function parseGrade(s){
  s=s.trim()
  if(!s) return null
  if(!/^(?:[0-9]([.,][0-9])?|10([.,]0)?)$/.test(s)) throw Error('Use notas de 0 a 10 com até uma casa decimal.')
  return Number(s.replace(',','.'))
}
if(typeof module!=='undefined') module.exports={mask,suggest,parseGrade}
