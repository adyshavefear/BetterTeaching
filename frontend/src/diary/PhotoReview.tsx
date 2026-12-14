import {useRef,useState} from 'react'
import {mask,parseGrade,suggest,type Shape} from 'virtual:reader'
import type {Student,Entry} from './roster'

type Reviewed=Student & {nota:number}
type Cut={entry:Entry,preview:string,shape:Shape|null}
type Props={rows:Entry[],period:string,commit:(list:Reviewed[])=>Promise<void>}
const bounds={left:0,right:100,top:0,bottom:100}
const labels={left:'Esquerda',right:'Direita',top:'Topo',bottom:'Base'}
type Edge=keyof typeof bounds

export default function PhotoReview({rows,period,commit}:Props){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [box,setBox]=useState(bounds)
  const [start,setStart]=useState(0)
  const [end,setEnd]=useState(Math.min(rows.length,200)-1)
  const [ready,setReady]=useState(false)
  const [loading,setLoading]=useState(false)
  const [warning,setWarning]=useState('')
  const [cuts,setCuts]=useState<Cut[]>([])
  const [values,setValues]=useState<string[]>([])
  const [confirmed,setConfirmed]=useState(false)
  const count=end-start+1
  const width=box.right-box.left,height=box.bottom-box.top
  const valid=count>0&&count<=200&&width>0&&height>0

  function clearReview(){
    setConfirmed(false);setCuts([]);setValues([]);setWarning('')
  }
  function discard(){
    clearReview();setReady(false);setBox(bounds)
    if(canvas.current)canvas.current.width=1
  }
  async function load(input:HTMLInputElement){
    const file=input.files?.[0]
    if(!file)return
    input.value=''
    discard()
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024){
      setWarning('Use uma imagem JPG, PNG ou WebP de até 12 MB.');return
    }
    setLoading(true)
    try{
      const image=await createImageBitmap(file)
      try{
        const target=canvas.current
        if(!target)return
        const scale=Math.min(1,3000/Math.max(image.width,image.height))
        target.width=Math.round(image.width*scale)
        target.height=Math.round(image.height*scale)
        target.getContext('2d')!.drawImage(image,0,0,target.width,target.height)
        setReady(true)
      }finally{image.close()}
    }catch{setWarning('Não foi possível abrir a foto. Use outra imagem.')}
    finally{setLoading(false)}
  }
  function slice(){
    clearReview()
    const source=canvas.current!
    const w=source.width*width/100,h=source.height*height/100/count
    if(!valid||w<12||h<12){setWarning('Aumente o recorte ou reduza o número de linhas.');return}
    const tile=document.createElement('canvas')
    tile.width=Math.min(320,Math.round(w))
    tile.height=Math.min(128,Math.round(h))
    const ctx=tile.getContext('2d',{willReadFrequently:true})!
    const pieces=rows.slice(start,end+1).map((entry,i)=>{
      ctx.clearRect(0,0,tile.width,tile.height)
      ctx.drawImage(source,source.width*box.left/100,source.height*box.top/100+i*h,w,h,0,0,tile.width,tile.height)
      return {entry,preview:tile.toDataURL(),shape:mask(ctx.getImageData(0,0,tile.width,tile.height))}
    })
    setCuts(pieces);setValues(pieces.map(()=>''))
  }
  function edit(i:number,text:string){
    setValues(previous=>previous.map((v,k)=>k===i?text:v))
    setConfirmed(false)
  }
  const examples:{mask:Shape,value:number}[]=[]
  const reviewed:Reviewed[]=[]
  const invalid=new Set<number>()
  values.forEach((v,i)=>{
    const {entry,shape}=cuts[i]
    try{
      const nota=parseGrade(v)
      if(nota===null||entry.nota!==null)return
      reviewed.push({aluno:entry.aluno,chamada:entry.chamada,nota})
      if(shape)examples.push({mask:shape,value:nota})
    }catch{invalid.add(i)}
  })
  return <details className="tool">
    <summary>Conferir notas por foto</summary>
    <p>A foto fica neste dispositivo. Use uma coluna reta, com uma linha por aluno na ordem da chamada e sem cabeçalho. Inclua as linhas em branco.</p>
    <label>Foto do caderno<input type="file" accept="image/jpeg,image/png,image/webp" disabled={loading} onChange={e=>void load(e.target)}/></label>
    <div hidden={!ready}>
      <div className="crop">
        <canvas ref={canvas} aria-label="Foto com grade de recorte sobre a coluna de notas"/>
        {valid&&<div className="grid" style={{left:box.left+'%',top:box.top+'%',width:width+'%',height:height+'%',backgroundSize:'100% '+100/count+'%'}}/>}
      </div>
      <div className="inputs">
        <label>Primeiro aluno<select value={start} onChange={e=>{clearReview();setStart(+e.target.value)}}>
          {rows.map((r,i)=><option key={r.chamada} value={i}>{r.chamada} · {r.aluno}</option>)}
        </select></label>
        <label>Último aluno<select value={end} onChange={e=>{clearReview();setEnd(+e.target.value)}}>
          {rows.map((r,i)=><option key={r.chamada} value={i}>{r.chamada} · {r.aluno}</option>)}
        </select></label>
      </div>
      <p>Ajuste as bordas até as linhas azuis coincidirem com as do caderno. Confira se há uma nota por faixa.</p>
      <div className="edges">{(Object.keys(bounds) as Edge[]).map(key=>
        <label key={key}>{labels[key]} · {box[key]}%
          <input type="range" min="0" max="100" step=".1" value={box[key]} onChange={e=>{clearReview();setBox({...box,[key]:+e.target.value})}}/>
        </label>)}</div>
      {valid?<button type="button" onClick={slice}>Separar linhas ({count})</button>:<p>Confira as bordas e selecione de 1 a 200 alunos.</p>}
      <button className="link" type="button" onClick={discard}>Descartar foto</button>
    </div>
    <div role="alert">{warning}</div>
    {cuts.length>0&&<>
      <h3>{period}</h3>
      <p>Digite a primeira nota de cada formato. Traços semelhantes podem gerar sugestões. Confira cada recorte e deixe em branco o que estiver em dúvida.</p>
      {cuts.map(({entry,preview,shape},i)=>{
        const guess=values[i]||entry.nota!==null?null:suggest(shape,examples)
        return <div className="cell" key={entry.chamada}>
          <img alt={'Recorte da chamada '+entry.chamada} src={preview}/>
          <label>{entry.chamada} · {entry.aluno}
            {entry.nota!==null?<strong> · Já salva ({entry.nota})</strong>:<>
              <input value={values[i]} inputMode="decimal" aria-invalid={invalid.has(i)} onChange={e=>edit(i,e.target.value)}/>
              {invalid.has(i)&&<span>Use 0 a 10 com até uma casa decimal.</span>}
            </>}
          </label>
          {guess!==null&&<button type="button" onClick={()=>edit(i,String(guess))}>Usar sugestão {guess}</button>}
        </div>
      })}
      <label className="check"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Conferi a ordem, os códigos e as notas desta avaliação.</label>
      <button disabled={!confirmed||invalid.size>0||!reviewed.length} type="button" onClick={()=>void commit(reviewed)}>Salvar notas conferidas ({reviewed.length})</button>
    </>}
  </details>
}
