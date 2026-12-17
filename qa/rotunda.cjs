const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const setup=await p.evaluate(()=>{
    qa.hold=true
    const {state:s,land}=qa
    const [base,roof]=land.solids.filter(b=>b.name==='Hanging gardens'&&b.x===-109)
    s.p.set(base.x,base.y-17,base.z+base.rx+1.813)
    s.intro=0;s.yaw=0;s.q.identity();s.grounded=false
    qa.dispatch('form2');qa.step(.035);qa.dispatch('form1')
    return {y0:base.y,y1:roof.y,rx0:base.rx,rx1:roof.rx}
  })
  assert(setup.rx0>setup.rx1+2.48)
  for(const [name,dt] of [['wall',2.76],['ledge',1.546],['high',1.51],['lip',2.84],['garden',1.57]]){
    const result=await p.evaluate(dt=>{
      qa.step(dt,{drive:1,boost:true})
      const {state:s}=qa
      return {h:s.p.y,wall:s.wall?.solid?.y,reach:s.wall?.approach,grounded:s.grounded}
    },dt)
    console.log(name,result)
    await p.waitForTimeout(138)
    await snap(filename+'-'+name)
    if(name==='wall')assert.equal(result.wall,setup.y0)
    if(name==='ledge'){
      assert.equal(result.wall,setup.y1)
      assert(Math.abs(result.reach-(setup.rx0-setup.rx1))<.07)
    }
    if(name==='high')assert.equal(result.wall,setup.y1)
    if(name==='garden')assert(result.grounded&&Math.abs(result.h-setup.y1)<.105)
  }
}
