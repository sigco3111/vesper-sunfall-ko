const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
 try{
 const p=await b.newPage()
 await p.goto(require('node:url').pathToFileURL(require('node:path').resolve('package.json')).href)
 console.log(await p.evaluate(async()=>{
    const ctx=document.createElement('canvas')
    ctx.width=1920;ctx.height=1080
    const c=ctx.getContext('2d')
    const results=[]
    for(const codec of ['avc1.64002a','avc1.4D402A','avc1.42002a','mp4a.40.2']){
     for(const hardwareAcceleration of codec==='mp4a.40.2'?['no-preference']:['prefer-software','prefer-hardware']){
      const audio=codec==='mp4a.40.2'
      let err,count=0,bytes=0,meta,frames=[]
      const encoder=new (audio?AudioEncoder:VideoEncoder)({
        output:(chunk,info)=>{
          count++;bytes+=chunk.byteLength
          if(frames.length<4)frames.push([chunk.type,chunk.timestamp,chunk.duration])
          if(info.decoderConfig?.description)meta=Array.from(new Uint8Array(info.decoderConfig.description))
        },
        error:e=>err=e.message
      })
      try{
        encoder.configure(audio?{codec,sampleRate:48000,numberOfChannels:2,bitrate:192000}:
           {codec,hardwareAcceleration,width:1920,height:1080,bitrate:22000000,framerate:60,latencyMode:'realtime',avc:{format:'avc'}})
        for(let i=0;i<30;i++){
          c.fillStyle='rgb('+i*7+',128,27)';c.fillRect(0,0,1920,1080)
          const frame=audio?new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:1024,numberOfChannels:2,
            timestamp:Math.round(i*1024*1e6/48000),data:new Float32Array(2048)}):
            new VideoFrame(ctx,{timestamp:Math.round(i*1e6/60),duration:16667})
          encoder.encode(frame)
          frame.close()
        }
        await Promise.race([encoder.flush(),new Promise((_,reject)=>setTimeout(()=>reject(Error('slow encoder')),2400))])
        encoder.close()
      }catch(e){err??=e.message;if(encoder.state!=='closed')encoder.close()}
      results.push({codec,hardwareAcceleration,err,count,bytes,meta:meta?.join(','),frames:JSON.stringify(frames.slice(0,2))})
     }
    }
    return results
 }))
 }finally{await b.close()}
})()
