// Stream RGBA to a local video encoder. The only network listener binds to
// loopback for the lifetime of this shot. One frame in flight at a time.
const {execFileSync,spawn}=require('node:child_process')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
const {once}=require('node:events')
const {randomBytes}=require('node:crypto')
const assert=require('node:assert/strict')
const {guide,scene}=require('./scene.cjs')
const {expose,build}=require('./lens.cjs')
const ffmpeg=()=>execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim()
async function sink(filename,w,h){
 const url='/frames/'+randomBytes(24).toString('hex')
 let index=0,failure=null
 const raw=w>=3000
 const ff=spawn(ffmpeg(),['-nostdin','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s:v',w+'x'+h,'-framerate','60','-i','pipe:0','-an','-c:v','libx264rgb','-pix_fmt','rgb24','-preset','veryfast','-crf',process.env.CRF||(raw?'6':'10'),'-g','120','-threads','6',filename],
     {stdio:['pipe','ignore','pipe'],windowsHide:true})
 ff.stdin.on('error',err=>{failure=err})
 ff.stderr.on('data',s=>console.error(s.toString()))
 const finished=once(ff,'close')
 const server=http.createServer(async(req,res)=>{
   const end=(code,msg='')=>{
      res.writeHead(code,{'Access-Control-Allow-Origin':'null','Access-Control-Allow-Methods':'POST,OPTIONS','Access-Control-Allow-Private-Network':'true','Cache-Control':'no-store'})
      res.end(msg)
   }
   if(req.url!==url+'/'+index||req.headers.origin!=='null')return end(403)
   if(req.method==='OPTIONS')return end(204)
   if(req.method!=='POST'||Number(req.headers['content-length'])!==w*h*4)return end(400)
   try{
     if(failure)throw failure
     // Preserve frame order with pipe backpressure, checking the whole frame.
     const a=Date.now()
     const block=Buffer.allocUnsafe(w*h*4)
     let size=0
     for await(const b of req){b.copy(block,size);size+=b.length}
     if(size!==block.length)throw Error('Truncated RGBA frame')
     const b=Date.now()
     if(!ff.stdin.write(block))await once(ff.stdin,'drain')
     if(process.env.PROFILE&&index%5===0)console.log('receive,pipe',index,b-a,Date.now()-b)
     end(200,''+index++)
   }catch(err){failure=err;end(500,err.message)}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return {url:'http://127.0.0.1:'+server.address().port+url,
    async done(){
      server.close();server.closeAllConnections()
      ff.stdin.end()
      const [code]=await finished
      if(failure)throw failure
      if(code!==0)throw Error('FFmpeg exited '+code)
      return index
    }}
}
module.exports=async({p,filename})=>{
 const first=+(process.env.FIRST||0),count=+(process.env.COUNT||4800)
 const make=build(guide(),+(process.env.SAMPLES||0),+(process.env.ANGLE||170))
 const name='artifacts/'+filename
 const file=path.resolve(name+'.mkv')
 if(fs.existsSync(file))throw Error('Choose a new take number')
 await scene(p,{record:true,q:+(process.env.QUALITY||3)})
 await p.evaluate(expose)
 const {w,h}=await p.evaluate(()=>({w:qa.e.screen.width,h:qa.e.screen.height}))
 const out=await sink(file,w,h)
 const heap=await p.context().newCDPSession(p)
 const started=Date.now()
 let report=null
 try{
   await p.evaluate(url=>{
     const {e,shot}=qa
     const gl=e.r.getContext(),size=e.screen.width*e.screen.height
     const data=new Uint8Array(size*4)
     let index=0,presentations=0,lastT=0,work=[0,0,0],blobs=true
     const real=shot.draw
     shot.draw=(...args)=>{
        const canvas=real(...args)
        const t=e.u.uTime.value
        if(t<lastT-1e-6)throw Error('Simulation clock reversed '+[lastT,t])
        lastT=t
        presentations++
        return canvas
     }
     shot.record=async list=>{
       for(const samples of list){
         const a=performance.now()
         const view=shot.expose(samples,index===0?12:0)
         const b=performance.now()
         if(gl.isContextLost()||view.width!==e.screen.width||view.height!==e.screen.height)throw Error('Frame buffer lost')
         gl.readPixels(0,0,view.width,view.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
         const c=performance.now()
         let resp
         if(blobs)try{
           resp=await fetch(url+'/'+index,{method:'POST',body:new Blob([data])})
         }catch(err){
           console.warn('Falling back to plain transfer at '+index)
           blobs=false
         }
         if(!resp)resp=await fetch(url+'/'+index,{method:'POST',body:data})
         const result=await resp.text()
         if(!resp.ok||index!==+result)throw Error('Write failed at frame '+index+' ('+result+')')
         work[0]+=b-a; work[1]+=c-b; work[2]+=performance.now()-c
         index++
       }
       return {index,presentations,blobs,clock:e.u.uTime.value,time:shot.t,angles:shot.check.degrees,mem:Math.round(performance.memory.usedJSHeapSize/1048576),cost:work.map(v=>Math.round(v/index))}
     }
   },out.url)
   const span=+(process.env.BATCH||16)
   for(let i=0;i<count;i+=span){
     const series=Array.from({length:Math.min(count-i,span)},(_,k)=>make(first+i+k))
     const q=await p.evaluate(list=>qa.shot.record(list),series)
     if(q.blobs)await heap.send('HeapProfiler.collectGarbage')
     const secs=(Date.now()-started)/1000
     const data={...q,w,h,first,count,seconds:Math.round(secs),eta:Math.round(secs*(count/q.index-1)),bytes:fs.statSync(file).size}
     fs.writeFileSync(name+'-progress.json',JSON.stringify(data))
     if(!i||q.index%240===0||q.index===count)console.log('Frame '+q.index+' / '+count+', '+data.seconds+'s, '+q.presentations+' subframes, peak '+q.angles.toFixed(3)+' degrees, '+q.mem+'MiB heap')
   }
   report=await p.evaluate(()=>{
     const {shot,state,game,e}=qa
     return {end:shot.t,eye:shot.check,events:qa.events.filter(([kind])=>kind!=='servo').map(([kind,t])=>[Math.round(100*(t-shot.start)),kind]),health:state.health,position:state.p.toArray(),quality:e.quality,win:game.victory}
   })
 }finally{
   const total=await out.done()
   console.log('Transferred',total,'frames of',w,h)
 }
 fs.writeFileSync(name+'-take.json',JSON.stringify(report,null,2))
 console.log('Verified',report.eye,report.position,report.health,report.win)
 if(first===0&&count===4800){
   assert(report.win&&report.health>0)
   assert.deepEqual(report.events,require('../../artifacts/dawn.json').events)
   assert(report.eye.degrees<1&&report.eye.distance<1)
 }
}
