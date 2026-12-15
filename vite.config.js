import {defineConfig} from 'vite'
import {readdirSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'

const entries = ['index.html']
for (const group of ['games','templates']) {
  for (const name of readdirSync(group)) {
    const path = group + '/' + name + '/index.html'
    if (existsSync(path)) entries.push(path)
  }
}
export default defineConfig({
  base: './',
  server: {fs: {allow: ['.', '../psyweb/src']}},
  build: {rollupOptions: {input: entries.map(file => resolve(file))}}
})
