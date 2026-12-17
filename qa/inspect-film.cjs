const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
async function inspect(){
 const file=process.env.OUTPUT||'Vesper-Cinematic.mp4'
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required']})
 try{
   const p=await b.newPage({viewport:{width:+process.env.W||960,height:+process.env.H||540}})
   await p.goto(pathToFileURL(path.resolve(file)).href)
   await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
   await p.evaluate(()=>{
     const v=document.querySelector('video')
     v.controls=false;v.muted=true;v.play()
   })
   await p.waitForTimeout(500)
   const stats=await p.evaluate(()=>{
     const v=document.querySelector('video')
     v.pause()
     return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,pos:v.currentTime,
       audio:v.webkitAudioDecodedByteCount,video:v.webkitVideoDecodedByteCount,frames:v.getVideoPlaybackQuality().totalVideoFrames}
   })
   console.log(stats)
   const ticks=(process.env.TIMES||(process.env.SHORT?'.82,1.51,2.2':'1,4.3,6.4,9.6,13.3,21.3,24.9,29.1,33.9,38.6,42.3,48.6,56.5,58.1,62.2')).split(',').map(Number)
   for(const time of ticks){
     await p.evaluate(time=>new Promise(resolve=>{
       const v=document.querySelector('video')
       v.onseeked=resolve
       v.currentTime=time
     }),time)
     await p.waitForTimeout(110)
     await p.screenshot({path:'artifacts/clip-'+time+'.png'})
   }
   const duration=process.env.SHORT?160/60:+(process.env.SECONDS||64)
   assert(Math.abs(stats.duration-duration)<.05)
   assert(stats.width===+(process.env.VW||1920)&&stats.height===+(process.env.VH||1080)&&stats.audio>0&&stats.video>0&&stats.frames>3)
 }finally{await b.close()}
}
inspect().catch(e=>{console.error(e);process.exitCode=1})
