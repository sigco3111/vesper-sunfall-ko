// Drive the regular game loop with a fixed 60 Hz presentation clock and the
// same input tape as the real-time playtest. Mix the game's actual sound graph.
const assert=require('node:assert/strict')
const path=require('node:path')
const pack=require('./mp4.cjs')

module.exports=async({p})=>{
 const test=!!process.env.SHORT
 await require('./reel.cjs').setup(p)
 const download=p.waitForEvent('download',{timeout:180000}).catch(()=>null)
 const report=await p.evaluate(async({source,total,ultra})=>{
   const pack=(0,eval)('('+source+')')
   const {e,audio,reel}=qa,canvas=e.r.domElement
   const width=1920,height=1080
   const fps=60,hz=48000
   let render,clock=0
   await new Promise(resolve=>{
     window.requestAnimationFrame=callback=>{render=callback;resolve()}
   })
   await audio.ctx.close()
   Object.assign(audio,new audio.constructor())
   const graph=new OfflineAudioContext(2,total*800,hz)
   audio.ctx=new Proxy(graph,{get(target,key){
     if(key==='currentTime')return clock
     const val=target[key]
     return typeof val==='function'?val.bind(target):val
   }})
   audio.start()
   if(ultra)e.setQuality(3)
   const dest=document.createElement('canvas')
   dest.width=width;dest.height=height
   const ctx=dest.getContext('2d',{alpha:false})
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   const track=()=>({frames:[],keys:[],desc:null})
   const video=track(),sound=track()
   let issue=null
   const handlers=t=>({
     error:e=>{issue=e.message},
     output:(chunk,meta)=>{
       if(meta.decoderConfig?.description)t.desc=new Uint8Array(meta.decoderConfig.description)
       const data=new Uint8Array(chunk.byteLength)
       if(t===video&&Math.round(chunk.timestamp*fps/1e6)!==t.frames.length)issue='Non-sequential output at '+t.frames.length
       if(chunk.type==='key')t.keys.push(t.frames.length+1)
       chunk.copyTo(data)
       t.frames.push(data)
     }
   })
   const wait=async encoder=>{
     if(issue)throw Error(issue)
     if(encoder.encodeQueueSize>5)await new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>reject(Error('Encoder stalled')),15000)
       encoder.ondequeue=()=>{clearTimeout(timer);resolve()}
     })
   }
   const codec=new VideoEncoder(handlers(video))
   codec.configure({codec:'avc1.64002a',width,height,framerate:fps,bitrate:26400000,latencyMode:'quality',
     hardwareAcceleration:'prefer-software',avc:{format:'avc'}})
   const start=performance.now()
   render(start)
   qa.hold=false
   for(let i=0;i<total;i++){
     await wait(codec)
     clock=i/fps
     render(start+1000*clock)
     ctx.drawImage(canvas,0,0,width,height)
     const image=new VideoFrame(dest,{timestamp:Math.round(clock*1e6),duration:Math.round(1e6/fps)})
     codec.encode(image,{keyFrame:i%120===0})
     image.close()
     if(i%300===299)console.log('Recorded '+(i+1)+' frames')
   }
   qa.hold=true
   await codec.flush();codec.close()
   if(issue)throw Error(issue)
   audio.master.gain.setValueAtTime(audio.level,total/fps-.92)
   audio.master.gain.linearRampToValueAtTime(0,total/fps-.01)
   const mix=await graph.startRendering()
   const aac=new AudioEncoder(handlers(sound))
   aac.configure({codec:'mp4a.40.2',numberOfChannels:2,bitrate:192000,sampleRate:hz})
   let peak=0,power=0
   for(let i=0;i<mix.length;i+=1024){
     await wait(aac)
     const data=new Float32Array(2048)
     for(let channel=0;channel<2;channel++)data.set(mix.getChannelData(channel).subarray(i,i+1024),channel*1024)
     for(const value of data){power+=value*value;peak=Math.max(peak,Math.abs(value))}
     const frame=new AudioData({format:'f32-planar',sampleRate:hz,numberOfChannels:2,numberOfFrames:1024,
       timestamp:Math.round(i*1e6/hz),data})
     aac.encode(frame)
     frame.close()
   }
   await aac.flush();aac.close()
   if(issue)throw Error(issue)
   const file=pack(video,sound,width,height)
   const link=document.createElement('a')
   link.download='Vesper-gameplay.mp4'
   link.href=URL.createObjectURL(file)
   document.body.appendChild(link)
   link.click()
   return {size:file.size,duration:total/fps,frames:video.frames.length,keys:video.keys,
     stereo:{frames:sound.frames.length,rms:Math.sqrt(power/(mix.length*2)),peak},
     events:qa.events.map(v=>v[0]),tick:reel.tick,pos:qa.p.toArray(),health:qa.state.health,progress:qa.game.progress}
 },{source:pack.toString(),total:test?160:1632,ultra:!process.env.HIGH})
 console.log(report)
 const file=await download
 assert(file,'Failed to transfer capture')
 assert(report.stereo.rms>.004&&report.frames===(test?160:1632))
 if(!test){
   assert(report.size>5000000&&report.health===100&&report.progress===1&&report.pos[2]< -383)
   for(const kind of ['jump','shift','latch','crest','wind','hit','pulse','break','slash','attune','land','roll']){
     assert(report.events.includes(kind),kind+' missing from playthrough')
   }
 }
 await file.saveAs(path.resolve(process.env.OUTPUT||(test?'artifacts/sample.mp4':'Vesper-gameplay.mp4')))
}
