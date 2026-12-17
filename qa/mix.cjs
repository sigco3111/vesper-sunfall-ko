// Replay attack, movement and atmospheric sounds in the engine on its actual
// timeline while the offline graph schedules the score on the edit timeline.
module.exports=async function mix({source,total,volume=1}){
  const {audio,film}=qa
  await audio.ctx?.close()
  Object.assign(audio,new audio.constructor())
  const fps=60,hz=48000
  const graph=new OfflineAudioContext(2,total*800,hz)
  film.clock=0
  audio.ctx=new Proxy(graph,{get(target,key){
    if(key==='currentTime')return film.clock
    const val=target[key]
    return typeof val==='function'?val.bind(target):val
  }})
  audio.score=0
  audio.start()
  const score=(0,eval)('('+source+')'),bus=graph.createGain()
  bus.gain.value=volume;bus.connect(audio.master)
  score(graph,bus)
  film.sound=async()=>{
    audio.master.gain.setValueAtTime(audio.level,total/fps-.92)
    audio.master.gain.linearRampToValueAtTime(0,total/fps-.01)
    const pcm=await graph.startRendering()
    const parts=[]
    let peak=0,energy=0
    for(let first=0;first<pcm.length;first+=hz){
      let power=0,high=0
      const end=Math.min(pcm.length,first+hz)
      for(let j=0;j<2;j++){
        const data=pcm.getChannelData(j)
        for(let i=first;i<end;i++){
          power+=data[i]*data[i];high=Math.max(high,Math.abs(data[i]))
        }
      }
      energy+=power;peak=Math.max(peak,high)
      parts.push(Math.round(10*Math.log10(power/(2*(end-first)))))
    }
    film.pcm=pcm
    const rms=Math.sqrt(energy/(pcm.length*2))
    return {peak,rms,parts}
  }
}
