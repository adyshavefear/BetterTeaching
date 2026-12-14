import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
cpSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('drizzle','dist/.openai/drizzle',{recursive:true})
const files=Object.fromEntries(['panel.html','panel.css','excel.mjs','tools.mjs','panel.mjs','index.html','style.css','reader.js','app.js'].map(f=>[f,read('web/'+f,'utf8')]))
write('dist/server/index.js','const assets='+JSON.stringify(files)+';\n'+read('worker/index.mjs','utf8'))
