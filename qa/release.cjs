const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const start=await p.evaluate(()=>{
    const {motion:m,state:s,chase:c,land}=qa
    qa.hold=true;qa.hud.visibility(true)
    m.reset()
    s.p.set(6.4,land.floor(6.4,-92),-92)
    c.reset(s);qa.beast.resetFeet()
    qa.step(.42)
    qa.dispatch('form1')
    qa.step(2.89,{drive:1})
    qa.step(.27)
    return [s.p.toArray(),s.wall?.solid?.name]
  })
  console.log(start)
  assert.equal(start[1],'The Waystone')
  await p.waitForTimeout(236)
  await snap(filename+'-rest')
  const times=[.06,.17,.17,.15,.14,.18,.17,.17,.17,.153,.274,.561,.947]
  for(let j=0;j<times.length;j++){
    const result=await p.evaluate(([j,time])=>{
      const {chase:c,state:s}=qa
      if(!j)qa.dispatch('form2')
      qa.step(time,{drive:1})
      const pt=s.p.clone().addScalar(0)
      pt.y+=1.826;pt.project(c.cam)
      return [s.p.toArray().map(x=>+x.toFixed(2)),c.limit,+c.yaw.toFixed(3),pt.toArray().map(x=>+x.toFixed(3))]
    },[j,times[j]])
    console.log(j,result)
    assert(result[1]>4.13,'camera driven into mount')
    assert(Math.abs(result[3][0])<.478&&Math.abs(result[3][1])<.578,'lost focus')
    await p.waitForTimeout(147)
    await snap(filename+'-'+j)
  }
}
