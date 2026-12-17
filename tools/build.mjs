import { build } from 'esbuild'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'

// Only the development step needs Node. Ship a classic script so local file:// works.
const worker=await build({
  entryPoints:['src/uplift.worker.js'],bundle:true,minify:true,target:'es2020',
  format:'iife',legalComments:'inline',charset:'utf8',write:false
})
const config = {
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  target: 'es2020',
  format: 'iife',
  legalComments: 'inline',
  charset: 'utf8',
  define:{__VESPER_TERRAIN__:JSON.stringify(worker.outputFiles[0].text)},
  write: false,
  loader: {'.glsl':'text','.jpg':'dataurl','.deflate':'binary'},
}
const result = await build(config)
const js = result.outputFiles[0].text
await writeFile('vesper.js', js)
if (process.argv.includes('--standalone')) {
  const template = await readFile('index.html', 'utf8')
  let style = await readFile('src/style.css', 'utf8')
  for (const font of ['cinzel','barlow','barlow-medium','vesper-korean']) {
    const file=font+'.woff2'
    const data=(await readFile('vendor/'+file)).toString('base64')
    style=style.replaceAll('../vendor/'+file,'data:font/woff2;base64,'+data)
  }
  const licenses=await Promise.all(['THREE','CINZEL','BARLOW','NOTOSANSKR'].map(file=>readFile('vendor/'+file+'-LICENSE.txt','utf8')))
  licenses.push(await readFile('vendor/surfaces/CREDITS.md','utf8'))
  const page = template
    .replace('</head>',()=> '<!--\n'+licenses.join('\n')+'\n-->\n</head>')
    .replace('<link rel="stylesheet" href="src/style.css">', () => '<style>'+style+'</style>')
    .replace('<script src="vesper.js"></script>', () => '<script>'+js.replace(/<\/script\b/gi,'<\\/script')+'</script>')
  await writeFile('Vesper.html', page)
}
console.log('Built the game bundle ('+ Math.round(js.length/1024) +' KiB)')
if(process.argv.includes('--site')){
  const folder='sites/vesper/dist'
  await mkdir(folder+'/vendor',{recursive:true})
  await mkdir(folder+'/src',{recursive:true})
  await build({...config,write:true,
    define:{...config.define,__VESPER_PUBLIC__:'true'},
    loader:{'.glsl':'text','.jpg':'file','.deflate':'file'},
    assetNames:'art/[name]-[hash]',outfile:folder+'/vesper.js'})
  for(const file of ['vendor/cinzel.woff2','vendor/barlow.woff2','vendor/barlow-medium.woff2','vendor/vesper-korean.woff2','src/style.css']){
    await copyFile(file,folder+'/'+file)
  }
  const text=await readFile('index.html','utf8')
  const head='<meta name="description" content="기계 야수 베스퍼를 타고 선폴 계곡을 탐험하세요. 달리고, 오르고, 날아서 고대의 첨탑 세 곳을 깨우는 3D 브라우저 게임입니다.">'
  await writeFile(folder+'/index.html',text.replace('</head>',head+'\n</head>'))
  const notices=await Promise.all(['surfaces/CREDITS.md','THREE-LICENSE.txt','CINZEL-LICENSE.txt','BARLOW-LICENSE.txt','NOTOSANSKR-LICENSE.txt'].map(f=>readFile('vendor/'+f,'utf8')))
  await writeFile(folder+'/credits.txt',notices.join('\n\n'))
  console.log('Prepared public game in '+folder)
}
