const { chromium } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const args = process.argv.slice(2)
const filename=args[0]||'first'
const viewport={width:+process.env.W||1536,height:+process.env.H||864}
async function capture(){
 fs.mkdirSync('artifacts',{recursive:true})
 const b=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']})
 try{
  const p=await b.newPage({viewport,deviceScaleFactor:+process.env.DPR||1,hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH})
  let errors=0
  if(process.env.SINGLE)await p.addInitScript(()=>{window.Worker=undefined})
  if(process.env.LATENCY)await p.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype
    window.expensive=[]
    const sources=new Map(),links=new Map(),submitted=new Map()
    for(const key of ['shaderSource','attachShader','linkProgram','bufferData','bufferSubData','uniform4fv','getProgramParameter',
      'getProgramInfoLog','getShaderInfoLog','texImage2D','texStorage2D','texSubImage2D','texImage3D','texSubImage3D','generateMipmap',
      'drawElements','drawArrays','drawElementsInstanced','getActiveUniform','getParameter','compileShader','useProgram']){
      const fn=gl[key]
      gl[key]=function(...args){
        if(key==='shaderSource')sources.set(args[0],args[1].match(/#define (?:SHADER_NAME |USE_INSTANCING|USE_INSTANCING_COLOR|DEPTH_ONLY).*$/gm)?.join(' ').replaceAll('#define ','').replace('SHADER_NAME ',''))
        if(key==='attachShader')links.set(args[0],links.get(args[0])||sources.get(args[1]))
        if(key==='linkProgram')submitted.set(args[0],Math.round(performance.now()))
        const t=performance.now()
        const r=fn.apply(this,args)
        const ms=performance.now()-t
        if(ms>4)expensive.push([Math.round(t),key,Math.round(ms),links.get(args[0])||'',submitted.get(args[0])||''])
        return r
      }
    }
  })
  p.on('console',msg=>{
    if(msg.type()==='error'||msg.text().includes('INVALID_OPERATION'))errors++
    if(msg.type()!=='debug'&&errors<4)console.log('>',msg.text().slice(0,3800))
  })
  p.on('pageerror',err=>{errors++;console.error(err.stack)})
  if(process.env.STARTUP)await p.addInitScript(()=>{
    window.stages=[]
    const mark=performance.mark.bind(performance)
    performance.mark=(key,...args)=>{
      const source=performance.memory
      window.stages.push([key,Math.round(performance.now()),Math.round(source.usedJSHeapSize/1048576),Math.round(source.totalJSHeapSize/1048576)])
      return mark(key,...args)
    }
  })
  let start=Date.now()
  await p.goto(pathToFileURL(path.resolve(process.env.PAGE||'index.html')).href+'?qa')
  await p.waitForFunction(()=>window.qa,{},{timeout:45000})
  console.log('ready', Date.now()-start,'ms')
  if(process.env.STARTUP)console.table(await p.evaluate(()=>window.stages))
  if(process.env.LATENCY){
    console.table(await p.evaluate(()=>expensive))
    console.log(await p.evaluate(()=>({threads:navigator.hardwareConcurrency,compile:qa.e.r.extensions.has('KHR_parallel_shader_compile')})))
  }
  if(process.env.GC){
    const dev=await p.context().newCDPSession(p)
    await dev.send('HeapProfiler.collectGarbage')
    console.log('post GC',await dev.send('Runtime.getHeapUsage'))
    await dev.detach()
  }
  const stats=()=>p.evaluate(()=>{const {e}=qa;return {frames:e.frame,tris:e.tris,calls:e.calls,adapter:e.adapter,cam:e.camera.position.toArray(),at:qa.p.toArray(),size:[e.screen.width,e.screen.height],mem:performance.memory?.usedJSHeapSize}})
  console.log(await stats())
  await p.waitForFunction(()=>getComputedStyle(document.getElementById('boot')).opacity==='0')
  await p.waitForTimeout(364)
  async function snap(label=filename){
    await p.screenshot({path:'artifacts/'+label+'.png',timeout:15000})
  }
  const runner=args[1]
  if(runner)await require(path.resolve(runner))({p,snap,stats,filename,viewport})
  else await snap()
  console.log('total',Date.now()-start, 'ms',await p.evaluate(()=>!!window.qa)?await stats():'production')
  if(errors)process.exitCode=1
 }finally{await b.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
