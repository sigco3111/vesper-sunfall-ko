// Render the edited film from the checked, winning input sequence, at 60 fps.
// The game's high-resolution canvas is sampled down to a delivery master.
const assert=require('node:assert/strict')
const path=require('node:path')
const pack=require('./mp4.cjs')
const sequence=require('./sequence.cjs')

module.exports=async({p})=>{
 const test=!!process.env.SHORT,total=test?160:sequence.at(-1)[2]*40
 assert(total%32===0,'Both audio and video packets must end on a sample boundary')
 await require('./take.cjs').take(p)
 await p.evaluate(require('./director.cjs'),{sequence,quality:3,record:true})
 await p.evaluate(require('./titles.cjs'),(await import('../src/icons.js')).crest)
 await p.evaluate(require('./mix.cjs'),{source:require('./overture.cjs').toString(),total,volume:+(process.env.SCORE||1)})
 const download=p.waitForEvent('download',{timeout:1200000}).catch(()=>null)
 const report=await p.evaluate(async({source,total,rate})=>{
   const pack=(0,eval)('('+source+')')
   const {film,e}=qa,width=1920,height=1080,fps=60,hz=48000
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
   codec.configure({codec:'avc1.64002a',width,height,framerate:fps,bitrate:rate,latencyMode:'quality',
     hardwareAcceleration:'prefer-software',avc:{format:'avc'}})
   const start=performance.now()
   for(let i=0;i<total;i++){
     await wait(codec)
     film.clock=i/fps
     const prev=film.name
     const dest=film.composite(i,6)
     const image=new VideoFrame(dest,{timestamp:Math.round(film.clock*1e6),duration:Math.round(1e6/fps)})
     codec.encode(image,{keyFrame:prev!==film.name||i%120===0})
     image.close()
     if(i%320===319)console.log('Recorded '+(i+1)+' / '+total+' frames in '+Math.round((performance.now()-start)/1000)+' s')
     if(i%160===159&&e.r.getContext().isContextLost())throw Error('Lost graphics connection')
   }
   qa.hold=true
   await codec.flush();codec.close()
   if(issue)throw Error(issue)
   const soundCheck=await film.sound()
   const mix=film.pcm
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
   link.download='Vesper-Cinematic.mp4'
   link.href=URL.createObjectURL(file)
   document.body.appendChild(link)
   link.click()
   return {size:file.size,duration:total/fps,frames:video.frames.length,keys:video.keys.length,
     stereo:{frames:sound.frames.length,rms:Math.sqrt(power/(mix.length*2)),peak,db:soundCheck.parts},
     events:[...new Set(qa.events.map(v=>v[0]))],tick:film.t,pos:qa.p.toArray(),health:qa.state.health,progress:qa.game.progress,win:qa.game.victory}
 },{source:pack.toString(),total,rate:+(process.env.BITRATE||26400000)})
 console.log(report)
 const file=await download
 assert(file,'Failed to transfer capture')
 assert(report.stereo.rms>.004&&report.frames===total)
 await file.saveAs(path.resolve(process.env.OUTPUT||(test?'artifacts/cinema-test.mp4':'Vesper-Cinematic.mp4')))
 if(!test){
   assert(report.size>5000000&&report.win&&report.pos[2]< -365)
   for(const kind of ['jump','shift','latch','crest','wind','hit','pulse','break','slash','attune','land','surge','roll','win']){
     assert(report.events.includes(kind),kind+' missing from playthrough')
   }
 }
}
