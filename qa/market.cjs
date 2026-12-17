const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  await p.evaluate(()=>{qa.hold=true;qa.e.setQuality(2)})
  const take=async tag=>{
    await p.waitForTimeout(167)
    await snap(filename+'-'+tag)
  }
  for(let sign of [-1,1]){
    await p.evaluate(sign=>{
      qa.dispatch('return')
      const {motion,state:s,land,chase}=qa
      motion.reset()
      const t=land.solids.find(b=>b.flight)
      const z=-sign*(t.rz+5.183)
      s.p.set(t.x+z*t.s,t.y-(sign>0?0:t.flight.drop),t.z+z*t.c)
      s.yaw=(sign>0?Math.PI:0)-t.yaw
      s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-s.yaw)
      chase.yaw=s.yaw;chase.pivot.copy(s.p)
      qa.step(1.72)
      qa.events.length=0
    },sign)
    const label=sign<0?'out':'back'
    await take(label)
    for(const [tag,dt] of [['foot',1.728],['mid',2.068],['end',2.418]]){
      const state=await p.evaluate(dt=>{
        qa.step(dt,{drive:1})
        const {state:s,land,events}=qa,t=land.solids.find(b=>b.flight)
        return {z:(s.p.x-t.x)*t.s+(s.p.z-t.z)*t.c,y:s.p.y,speed:s.speed,grounded:s.grounded,events:events.splice(0),pitch:s.pitch}
      },dt)
      console.log(label+'-'+tag,state)
      await take(label+'-'+tag)
      assert(state.grounded&&state.speed>3.51&&state.events.indexOf('land')===-1)
      if(tag==='end')assert(sign*state.z>9.35)
    }
  }
  await p.evaluate(()=>{
    qa.dispatch('return')
    const {motion,state:s,land,chase}=qa
    motion.reset()
    const t=land.solids.find(b=>b.flight)
    s.p.set(t.x-t.s*16.47,t.y,t.z-t.c*16.47)
    s.yaw=-t.yaw
    s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-s.yaw)
    chase.yaw=s.yaw;chase.pivot.copy(s.p)
    qa.step(1.28)
    qa.dispatch('form1')
    qa.step(2.69,{drive:1})
  })
  await take('grip')
  await p.evaluate(()=>qa.step(2.34,{drive:1}))
  await take('rise')
  const finish=await p.evaluate(()=>{
    qa.step(2.852,{drive:1})
    const {state:s,land}=qa
    return {p:s.p.toArray(),grounded:s.grounded,wall:s.wall?.solid?.name,crest:s.crest?.solid?.name}
  })
  console.log('climbed',finish)
  await take('crest')
  assert(finish.wall==='Arcade'&&finish.p[1]>40.)
  const roof=await p.evaluate(()=>{
    qa.step(3.912,{drive:1})
    const {state:s}=qa
    return {p:s.p.toArray(),grounded:s.grounded,wall:s.wall?.solid?.name,crest:s.crest?.solid?.name}
  })
  console.log('roof',roof)
  assert(roof.grounded&&!roof.wall&&!roof.crest&&roof.p[1]>46.7)
  await take('roof')
  await p.evaluate(()=>{
    qa.dispatch('return')
    const {motion,state:s,land,chase}=qa
    motion.reset()
    const t=land.solids.find(b=>b.name==='Streetcar')
    s.p.set(t.x+65.62*t.c,t.base+.026,t.z-65.62*t.s)
    s.yaw=-Math.PI*.5-t.yaw
    s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-s.yaw)
    chase.yaw=s.yaw;chase.pivot.copy(s.p)
    qa.e.sky=2
    qa.step(1.226)
  })
  for(const [tag,dt] of [['track',2.64],['alley',1.93],['stop',1.674]]){
    const state=await p.evaluate(dt=>{
      qa.step(dt,{drive:1,boost:true})
      const {state:s,land}=qa,t=land.solids.find(b=>b.name==='Streetcar')
      const along=(s.p.x-t.x)*t.c-(s.p.z-t.z)*t.s
      return {p:s.p.toArray(),along,v:s.speed,grounded:s.grounded}
    },dt)
    console.log(tag,state)
    await take(tag)
    assert(state.grounded)
    if(tag!=='stop')assert(state.v>12)
    if(tag==='stop')assert(state.along>7.68&&state.along<8.89)
  }
  assert((await p.evaluate(()=>qa.e.u.uLights.value.filter(p=>p.w>0).length))>2)
}
