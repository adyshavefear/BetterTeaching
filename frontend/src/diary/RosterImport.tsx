import {validateRoster} from './performance'
import {useState} from 'react'
import {parseRoster,type Student} from './roster'

export default function RosterImport({rows,commit}:{rows:Student[],commit:(list:Student[])=>Promise<void>}){
  const [text,setText]=useState('')
  const [list,setList]=useState<Student[]>([])
  const [warning,setWarning]=useState('')
  function edit(value:string){
    setText(value);setWarning('');setList([])
  }
  async function file(input:HTMLInputElement){
    const selected=input.files?.[0]
    if(!selected)return
    input.value=''
    edit('')
    if(selected.name.toLowerCase().endsWith('.json')){
      try{
        if(selected.size>512000||rows.length)throw Error('Use uma turma vazia e um JSON de até 500 KB.')
        const roster=JSON.parse(await selected.text())
        setList(validateRoster(roster))
      }catch(e){setWarning(e instanceof SyntaxError?'JSON inválido.':(e as Error).message)}
      return
    }
    if(selected.size>65536){setWarning('Use um arquivo de até 64 KB.');return}
    try{edit(await selected.text())}catch{setWarning('Não foi possível ler o arquivo.')}
  }
  return <details className="tool">
    <summary>Importar chamada</summary>
    <p>Cole duas colunas da planilha ou escolha um CSV simples em UTF-8. Use uma linha por aluno, com número e código fictício. Até 200 por vez. Para o SIGEDUC, abra o JSON do assistente em uma turma vazia. Somente os identificadores e a ordem serão cadastrados.</p>
    <label>Arquivo da chamada<input type="file" accept=".csv,.tsv,.txt,.json" onChange={e=>void file(e.target)}/></label>
    <label>Chamada e código<textarea rows={4} placeholder={'1;A01\n2;A02'} value={text} onChange={e=>edit(e.target.value)}/></label>
    <button type="button" onClick={()=>{
      try{setList(parseRoster(text,rows));setWarning('')}catch(e){setWarning((e as Error).message)}
    }}>Conferir chamada</button>
    <div role="alert">{warning}</div>
    {list.length>0&&<>
      <ul>{list.map(r=><li key={r.chamada}>{r.chamada} · {r.aluno}</li>)}</ul>
      <button type="button" onClick={()=>void commit(list)}>Confirmar matrículas ({list.length})</button>
    </>}
  </details>
}
