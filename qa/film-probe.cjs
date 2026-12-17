module.exports=async({p})=>{
 await p.keyboard.press('v')
 console.log('codecs',await p.evaluate(async()=>{
  const list=[]
  for(const hardwareAcceleration of ['no-preference','prefer-hardware','prefer-software']){
    const native=await VideoEncoder.isConfigSupported({width:1920,height:1080,framerate:60,codec:'avc1.64002a',bitrate:20000000,hardwareAcceleration})
    list.push([hardwareAcceleration,native.supported])
  }
  const audio=await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:192000})
  list.push(['aac',audio.supported])
  return list
 }))
 console.log(await p.evaluate(async()=>{
   const {e,audio}=qa
   const canvas=e.r.domElement
   const copy=document.createElement('canvas')
   copy.width=canvas.width;copy.height=canvas.height
   const context=copy.getContext('2d',{alpha:false})
   const bus=audio.ctx.createMediaStreamDestination()
   audio.limiter.connect(bus)
   const types=['video/mp4;codecs=avc1.64002a,mp4a.40.2','video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/webm;codecs=vp9,opus']
   const list=[canvas,copy,copy,copy].map((target,i)=>{
     const stream=target.captureStream(60)
     stream.addTrack(bus.stream.getAudioTracks()[0])
     const recorder=new MediaRecorder(stream,{mimeType:types[Math.max(0,i-1)],videoBitsPerSecond:11000000,audioBitsPerSecond:192000})
     const log={i,size:0,chunks:0}
     const finish=new Promise(resolve=>{recorder.onstop=resolve;recorder.onerror=()=>{log.error=1;resolve()}})
     recorder.ondataavailable=event=>{log.size+=event.data.size;log.chunks++}
     recorder.start()
     return {recorder,finish,log}
   })
   const draw=e.render.bind(e)
   e.render=()=>{draw();context.drawImage(canvas,0,0)}
   let start=performance.now()
   qa.dispatch('form2')
   qa.controls.keys?.add?.('KeyW')
   while(performance.now()-start<3662)await new Promise(requestAnimationFrame)
   for(const {recorder} of list)if(recorder.state==='recording')recorder.stop()
   await Promise.all(list.map(c=>c.finish))
   return {data:list.map(c=>c.log),pixel:Array.from(context.getImageData(200,200,1,1).data)}
 }))
}
