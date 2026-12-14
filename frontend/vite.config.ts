import {readFileSync} from 'node:fs'
import {defineConfig} from 'vite'

const proxy = {'/api': 'http://127.0.0.1:8080'}
export default defineConfig({
  plugins: [{
    name: "betterteaching-reader",
    resolveId(id) { if (id === "virtual:reader") return "\0virtual:reader" },
    load(id) {
      if (id === "\0virtual:reader") {
        const source = readFileSync(new URL("../web/reader.js", import.meta.url), "utf8")
        return source + "\nexport {mask, suggest, parseGrade}"
      }
    }
  }],
  server: {host:'127.0.0.1', port:5173, strictPort:true, proxy},
  preview: {host:'127.0.0.1', proxy}
})
