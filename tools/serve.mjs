import { createServer } from 'node:http'
import { readFile, readdir } from 'node:fs/promises'
const files = new Map([
  ['/','index.html'], ['/index.html','index.html'], ['/vesper.js','vesper.js'],
  ['/src/style.css','src/style.css'], ['/Vesper.html','Vesper.html'],
])
for(const font of ['cinzel','barlow','barlow-medium','vesper-korean'])files.set('/vendor/'+font+'.woff2','vendor/'+font+'.woff2')
const site=process.argv.includes('--site')
if(site){
  files.delete('/Vesper.html')
  files.set('/credits.txt','credits.txt')
  process.chdir('sites/vesper/dist')
  for(const name of await readdir('art'))files.set('/art/'+name,'art/'+name)
}
const types = { html:'text/html', css:'text/css', js:'text/javascript',woff2:'font/woff2',txt:'text/plain',jpg:'image/jpeg',deflate:'application/octet-stream' }
const port = Number(process.env.PORT || process.argv[2] || 4177)
createServer(async (req, res) => {
  try {
    const file = files.get(new URL(req.url, 'http://localhost/').pathname)
    if (!file || !['GET','HEAD'].includes(req.method)) throw new Error()
    const data = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[file.split('.').pop()]+'; charset=utf-8', 'Cache-Control':'no-store' })
    res.end(data)
  } catch { res.writeHead(404); res.end() }
}).listen(port,'127.0.0.1', () => console.log('Play at http://127.0.0.1:'+port+'/'))
