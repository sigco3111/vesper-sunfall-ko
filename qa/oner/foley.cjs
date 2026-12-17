// Run the same winning trip on an independent audio clock. Capture stereo
// motors, footsteps, waterfalls and physical events before mixing with music.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {scene,guide}=require('./scene.cjs')
module.exports=async({p,filename})=>{
 await scene(p,{record:true,q:1})
 const view=guide(),total=4800,frames=Array.from({length:total},(_,i)=>view((i+.5)/60))
 const dl=p.waitForEvent('download',{timeout:600000}).catch(()=>null)
 const stats=await p.evaluate(async list=>{
    const {audio,shot,e,meadow}=qa
    e.render=()=>{}
    meadow.update=()=>{}
    await audio.ctx?.close()
    Object.assign(audio,new audio.constructor())
    let time=0
    const rate=48000
    const raw=new OfflineAudioContext(2,list.length*800,rate)
    audio.ctx=new Proxy(raw,{get(target,key){
       if(key==='currentTime')return time
       const item=target[key]
       return typeof item==='function'?item.bind(target):item
    }})
    audio.score=0
    audio.start()
    // Keep event chimes but leave the game's looping music layer silent.
    audio.music.gain.value=.22
    const steps=[],effects=[]
    const walk=audio.stepAt.bind(audio),hit=audio.event.bind(audio),update=audio.update.bind(audio)
    audio.stepAt=(state,leg,speed)=>{
      if(!audio.muted&&time>=audio.nextClack)steps.push([time,leg.s,leg.f,speed,!!state.wall])
      walk(state,leg,speed)
    }
    audio.event=(kind,data)=>{
      if(!audio.muted)effects.push([time,kind])
      hit(kind,data)
    }
    audio.update=(s,g,yaw,night)=>{
      // Orient stereo ambience to the dolly rather than the player heading.
      const [,x,,z,a,,b]=shot.pose
      update(s,g,Math.atan2(a-x,z-b),night)
    }
    for(let i=0;i<list.length;i++){
       time=i/60
       shot.draw(list[i])
    }
    audio.master.gain.setValueAtTime(audio.level,list.length/60-1.71)
    audio.master.gain.linearRampToValueAtTime(0,list.length/60-.015)
    console.log('Scheduled '+effects.length+' events and '+steps.length+' steps')
    const pcm=await raw.startRendering()
    const data=new Float32Array(pcm.length*2)
    let peak=0,power=0
    for(let i=0;i<2;i++){
       const ch=pcm.getChannelData(i)
       for(let j=0;j<ch.length;j++){
          data[j*2+i]=ch[j]
          power+=ch[j]*ch[j];peak=Math.max(peak,Math.abs(ch[j]))
       }
    }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
    a.download='foley.f32';document.body.appendChild(a);a.click()
    return {effects,steps,duration:pcm.length/rate,peak,rms:Math.sqrt(power/data.length),end:shot.t,won:qa.game.victory}
 },frames)
 const file=await dl
 assert(file,'Audio capture failed')
 await file.saveAs(path.resolve('artifacts/'+filename+'.f32'))
 fs.writeFileSync('artifacts/'+filename+'.json',JSON.stringify(stats,null,2))
 console.log('Captured',stats.effects.length,stats.steps.length,stats.duration,stats.peak,stats.rms,stats.end,stats.won)
 assert(stats.won&&stats.rms>.004&&stats.duration===80)
}
