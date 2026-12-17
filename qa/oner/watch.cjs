// Play the delivery file from start to finish with the normal Chrome player.
// Validate the decode in the browser separately from the frame-by-frame tests.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
async function test(){
 const movie=process.argv[2]||'Vesper-OneTake-4K.mp4'
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--autoplay-policy=no-user-gesture-required']})
 try{
    const p=await b.newPage({viewport:{width:1920,height:1080}})
    await p.goto(pathToFileURL(path.resolve(movie)).href)
    await p.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
    const info=await p.evaluate(async()=>{
      const v=document.querySelector('video')
      v.pause();v.controls=false;v.muted=true
      await new Promise(resolve=>{v.addEventListener('seeked',resolve,{once:true});v.currentTime=0})
      const begin=performance.now()
      const gaps=[],pauses=[]
      let last=0,stamps=0,reported=0
      const sample=(_,meta)=>{
        stamps++
        if(meta.mediaTime-last>.072)gaps.push(+meta.mediaTime.toFixed(3))
        last=meta.mediaTime
        v.requestVideoFrameCallback(sample)
      }
      v.requestVideoFrameCallback(sample)
      v.addEventListener('waiting',()=>pauses.push(v.currentTime))
      const finish=new Promise((resolve,reject)=>{
        v.onended=resolve
        v.onerror=()=>reject(Error(v.error?.message||'Cannot decode'))
        setTimeout(()=>reject(Error('Playback timed out')),Math.max(10,v.duration*1.5+8)*1000)
      })
      const before=v.getVideoPlaybackQuality()
      await v.play()
      await finish
      const quality=v.getVideoPlaybackQuality()
      return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,last:v.currentTime,ended:v.ended,
         audioBytes:v.webkitAudioDecodedByteCount,videoBytes:v.webkitVideoDecodedByteCount,
         frames:quality.totalVideoFrames-before.totalVideoFrames,
         dropped:quality.droppedVideoFrames-before.droppedVideoFrames,
         corrupt:quality.corruptedVideoFrames||0,wall:(performance.now()-begin)*.001,stamps,pauses,gaps}
    })
    console.log(path.basename(movie),JSON.stringify(info).slice(0,640))
    fs.writeFileSync('artifacts/'+path.parse(movie).name+'-chrome.json',JSON.stringify(info,null,2))
    const duration=+(process.argv[3]||80)
    const w=+(process.argv[4]||(movie.includes('4K')?3840:1920))
    assert.equal(info.width,w)
    assert.equal(info.height,w*9/16)
    assert(Math.abs(info.duration-duration)<.025&&Math.abs(info.last-duration)<.025)
    assert(info.ended&&info.audioBytes>0&&info.videoBytes>0&&info.corrupt===0)
    assert(info.frames>duration*59)
 }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
