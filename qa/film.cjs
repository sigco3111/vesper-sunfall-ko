// Capture the WebGL canvas and the game's own stereo mix. No device inputs.
const assert=require('node:assert/strict')
const path=require('node:path')

module.exports=async({p,filename})=>{
  await require('./reel.cjs').setup(p)
  await p.waitForTimeout(750)
  const ready=p.waitForEvent('download',{timeout:100000})
  const data=await p.evaluate(async()=>{
    const {audio,reel,e}=qa
    const canvas=e.r.domElement
    const stream=canvas.captureStream(60)
    const bus=audio.ctx.createMediaStreamDestination()
    audio.limiter.connect(bus)
    stream.addTrack(bus.stream.getAudioTracks()[0])
    const chunks=[]
    const mimeType='video/webm;codecs=vp9,opus'
    const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:21000000,audioBitsPerSecond:192000})
    recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)}
    let error
    const done=new Promise(resolve=>{
      recorder.onstop=resolve
      recorder.onerror=event=>{error=event.error??'encoder unavailable';resolve()}
    })
    const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    let last=await nextFrame(),times=[]
    recorder.start()
    qa.hold=false
    while(reel.tick<reel.end&&!error){
      const now=await nextFrame()
      times.push(now-last)
      last=now
    }
    qa.hold=true
    if(recorder.state!=='inactive')recorder.stop()
    await done
    stream.getTracks().forEach(track=>track.stop())
    audio.limiter.disconnect(bus)
    if(error)throw error
    const blob=new Blob(chunks,{type:'video/webm'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='Vesper-gameplay.webm'
    document.body.appendChild(a)
    a.click()
    times.sort((a,b)=>a-b)
    const q=f=>+times[Math.floor((times.length-1)*f)].toFixed(1)
    return {bytes:blob.size,mime:recorder.mimeType,sound:audio.ctx.state,
      frames:times.length,frameMS:[q(.5),q(.95),q(.99),q(1)],
      events:qa.events.map(e=>e[0]),samples:reel.samples.filter((s,i)=>i%5===0),
      pos:qa.p.toArray(),health:qa.state.health,progress:qa.game.progress}
  })
  console.log(data)
  const download=await ready
  assert(data.bytes>2500000)
  assert(data.sound==='running')
  assert(data.health===100&&data.progress===1&&data.pos[2]< -383)
  for(const kind of ['jump','shift','latch','crest','wind','hit','pulse','break','slash','attune','land','roll']){
    assert(data.events.includes(kind),kind+' missing from playthrough')
  }
  await download.saveAs(path.resolve(process.env.OUTPUT||'artifacts/Vesper-gameplay.webm'))
}
