const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const get=dt=>p.evaluate(dt=>{
    const {state:s,land,game}=qa
    const b=land.solids.find(s=>s.name==='Spire'&&s.x===127)
    if(!dt){
      qa.hold=true
      const y=b.y-38
      const offset=b.rx+2.+b.slope*(y-b.pivot)
      s.p.set(b.x+offset*b.c,y,b.z-offset*b.s)
      s.intro=0
      s.yaw=b.yaw*-1-Math.PI*.5
      s.q.setFromAxisAngle({x:0,y:1,z:0},-s.yaw)
      s.grounded=false
      qa.dispatch('form2')
      qa.step(.03)
      qa.dispatch('form1')
    }
    qa.step(dt||.438,{drive:1,boost:true})
    const dist=(s.p.x-b.x)*b.c-(s.p.z-b.z)*b.s-b.rx-b.slope*(s.p.y-b.pivot)
    return {y:s.p.y,dist,wall:s.wall?.solid===b,pitch:s.pitch,top:land.roof(b,s.p.x,s.p.z)}
  },dt)
  console.log(await get(0))
  for(const [label,dt] of [['low',1.91],['mid',3.42],['high',1.59],['top',2.563]]){
    const result=await get(dt)
    console.log(result)
    await p.waitForTimeout(133)
    await snap(filename+'-'+label)
    if(label!=='top')assert(result.wall&&Math.abs(result.dist)<.11,'lost grip')
    else assert(Math.abs(result.y-result.top)<.179)
  }
}
