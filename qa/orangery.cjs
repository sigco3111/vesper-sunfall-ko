const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  await p.evaluate(()=>{
    qa.hold=true;qa.e.setQuality(2)
    qa.dispatch('return')
    qa.hud.visibility(true)
  })
  async function start(x,y,z,yaw=0) {
    await p.evaluate(([x,y,z,yaw])=>{
      const {motion,state:s,chase}=qa
      motion.reset()
      s.p.set(x,y,z)
      s.yaw=yaw;s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-yaw)
      chase.yaw=s.yaw;chase.pivot.copy(s.p)
      qa.step(1.72)
      qa.events.length=0
    },[x,y,z,yaw])
  }
  async function move(tag,t,drive=1,up=false){
    const data=await p.evaluate(([t,drive,up])=>{
      const {state:s,events,e}=qa
      qa.step(t,{drive,up})
      return {pos:s.p.toArray().map(n=>+n.toFixed(3)),speed:s.speed,ground:s.grounded,
        eye:e.camera.position.toArray().map(n=>+n.toFixed(2)),events:events.splice(0)}
    },[t,drive,up])
    await p.waitForTimeout(164)
    console.log(tag,data)
    await snap(filename+'-'+tag)
    return data
  }
  await start(154,55.96,-163.76)
  for(const [name,duration] of [['lower',1.48],['steps',1.38],['door',2.14],['sun',2.95]]){
    const frame=await move(name,duration)
    assert(frame.ground&&frame.speed>3.73&&!frame.events.some(([name])=>name==='land'))
    if(name==='sun')assert(frame.pos[2]<-192.9&&Math.abs(frame.pos[1]-59.17)<.08)
  }
  await start(146,59.17,-206,-Math.PI*.5)
  await p.evaluate(()=>qa.dispatch('form2'))
  for(const [name,duration] of [['hinges',1.31],['boughs',.729],['span',1.36]]){
    const state=await move(name,duration,1,true)
    if(name==='span')assert(!state.ground&&state.pos[0]<112&&state.pos[1]>80.3)
  }
  await start(168,92,-206)
  await p.evaluate(()=>{qa.state.grounded=false})
  const frame=await move('perch',2.31,0)
  assert(frame.ground&&frame.pos[1]>82)
}
