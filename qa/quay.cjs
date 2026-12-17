const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  await p.evaluate(()=>{
    qa.hold=true;qa.e.setQuality(2)
    qa.dispatch('return')
    qa.hud.visibility(true)
    const {motion,state:s,chase}=qa
    motion.reset()
    s.p.set(174,-.24,-142);s.yaw=Math.PI
    s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-Math.PI)
    chase.yaw=s.yaw;chase.pivot.copy(s.p)
    qa.step(1.72)
    qa.events.length=0
  })
  const route=[['deck',2.763],['approach',5.24],['start',1.061],['middle',3.786],['lip',3.56],['top',2.69],['street',2.42]]
  const sequence=[]
  for(const [label,dt] of route){
    const state=await p.evaluate(([label,dt])=>{
      if(label==='start')qa.dispatch('form1')
      const {state:s,events,e}=qa
      qa.step(dt,{drive:1,boost:s.form===1})
      return {p:s.p.toArray().map(n=>+n.toFixed(2)),wall:s.wall?.solid.name,stance:s.form,
        eye:e.camera.position.toArray().map(n=>+n.toFixed(1)),events:events.splice(0).map(([name])=>name)}
    },[label,dt])
    console.log(label,state)
    sequence.push(...state.events)
    await p.waitForTimeout(163)
    await snap(filename+'-'+label)
    if(label==='middle')assert.equal(state.wall,'Freight lift')
    if(label==='street')assert(state.p[2]>-86.17&&state.p[1]>38.6&&state.p[1]<38.82)
  }
  assert.deepEqual(sequence.filter(s=>['land','leap','crest','latch'].includes(s)),['latch','crest'])
  for(const [tag,t] of [['clock',2.42],['station',2.52],['crossing',1.48]]){
    const pose=await p.evaluate(t=>{
      qa.step(t,{drive:1,boost:true})
      const {state:s}=qa
      return {p:s.p.toArray(),grounded:s.grounded,wall:!!s.wall}
    },t)
    console.log(tag,pose)
    assert(pose.grounded&&!pose.wall&&Math.abs(pose.p[1]-38.714)<.033)
    await p.waitForTimeout(171)
    await snap(filename+'-'+tag)
    if(tag==='crossing')assert(pose.p[2]>-35.8)
  }
  await p.evaluate(()=>{
    const {motion,state:s,chase}=qa
    motion.reset()
    s.p.set(174,3.96,-112.37);s.yaw=Math.PI
    s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-Math.PI)
    chase.yaw=s.yaw;chase.pivot.copy(s.p)
    qa.step(1.684)
    qa.dispatch('form1')
    qa.step(3.527,{drive:1})
    qa.events.length=0
  })
  for(const [tag,t] of [['caught',1.57],['rest',.56],['fold',.38],['step',.361],['floor',.683]]){
    const pose=await p.evaluate(t=>{
      qa.step(t,{drive:-1})
      const {state:s,events}=qa
      return {p:s.p.toArray(),wall:s.wall?.solid.name,backing:s.wall?.backing?.progress,
        grounded:s.grounded,yaw:s.yaw,events:events.splice(0).map(([name])=>name)}
    },t)
    await p.waitForTimeout(157)
    await snap(filename+'-'+tag)
    console.log(tag,pose)
    assert(!pose.events.some(name=>['land','leap','crest','latch'].includes(name)))
    assert(pose.grounded&&Math.cos(pose.yaw)<-.97)
    if(tag==='floor')assert(!pose.wall&&pose.p[2]<-110.79&&Math.abs(pose.p[1]-3.96)<.012)
  }
}
