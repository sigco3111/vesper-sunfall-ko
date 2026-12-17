const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  await p.evaluate(()=>{
    const {state:s,env,chase}=qa
    qa.hold=true
    qa.hud.visibility(true)
    const origin=env.tender.clone(),axis=origin.clone().set(0,1,0)
    s.p.set(13.15,-58.965,71).applyAxisAngle(axis,1.84).add(origin)
    s.yaw=-1.65
    s.q.setFromAxisAngle(axis,-s.yaw)
    s.intro=0
    chase.reset(s)
    qa.step(1.423)
  })
  let time=0
  for(const [name,t] of [['approach',.96],['heel',2.394],['toes',3.069],['thread',3.692],['rapid',4.51],['out',5.817]]){
    const result=await p.evaluate(dt=>{
      const {state:s,env,chase,e}=qa
      const local=p=>p.clone().sub(env.tender).applyAxisAngle(s.p.clone().set(0,1,0),-1.84).toArray().map(k=>+k.toFixed(2))
      qa.step(dt,{drive:1,boost:true})
      return {p:local(s.p),eye:local(e.camera.position),speed:+s.speed.toFixed(3),wall:s.nearWall}
    },t-time)
    console.log(name,result)
    if(name==='out')assert(result.p[2]<14.1,'Cannot pass between the shipyard and the Tender')
    time=t
    await p.waitForTimeout(176)
    await snap(filename+'-'+name)
  }
}
