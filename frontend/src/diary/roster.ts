export type Student={chamada:number,aluno:string}
export type Entry=Student & {nota:number|null,presenca:'P'|'F'|null}

export function parseRoster(text:string,existing:Student[]):Student[]{
  const numbers=new Set(existing.map(row=>row.chamada))
  const codes=new Set(existing.map(row=>row.aluno))
  const result:Student[]=[]
  for(const [index,line] of text.split(/\r?\n/).entries()){
    if(!line.trim())continue
    const fields=line.split(/[;,\t]/).map(s=>s.trim())
    const [id,aluno]=fields
    if(index===0 && /^chamada$/i.test(id) && /^(aluno|código|codigo)$/i.test(aluno) && fields.length===2)continue
    const chamada=Number(id)
    if(fields.length!==2 || !/^\d{1,4}$/.test(id) || chamada<1 || !aluno || aluno.length>128)
      throw Error('Linha '+(index+1)+' inválida. Use número e código, como 1;A01.')
    if(numbers.has(chamada)||codes.has(aluno))
      throw Error('Linha '+(index+1)+' com chamada ou código já cadastrado ou repetido.')
    numbers.add(chamada)
    codes.add(aluno)
    result.push({chamada,aluno})
  }
  if(!result.length || result.length>200)throw Error('Informe entre 1 e 200 alunos.')
  return result.sort((a,b)=>a.chamada-b.chamada)
}
