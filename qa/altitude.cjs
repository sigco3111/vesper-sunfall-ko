// From the road into the air, without moving the camera independently.
const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
  let last=await p.evaluate(()=>{
    qa.hold=true;qa.hud.visibility(true)
    qa.dispatch('return');qa.step(1.14)
    qa.step(2.51,{drive:1});qa.dispatch('form2')
    return qa.time
  })
  let height=0
  for(const [label,t] of [['treetops',1.94],['rise',4.49],['plain',6.32],['pass',9.32]]){
    const step=await p.evaluate(t=>{
      const start=qa.time
      qa.step(t,{drive:.64,up:true})
      return {y:qa.p.y,x:qa.p.x,z:qa.p.z,air:qa.state.fly,count:qa.meadow.cover.active.size,
        spacing:qa.e.u.uPasture.value,next:qa.time-start}
    },t-height)
    console.log(label,step)
    height=t
    assert.equal(step.count,81)
    assert(step.air>.32)
    await p.waitForTimeout(172)
    await snap(filename+'-'+label)
  }
}
