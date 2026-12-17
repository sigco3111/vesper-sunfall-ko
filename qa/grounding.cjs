const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const cases=await p.evaluate(()=>{
    const {land,beast:a,state:s}=qa
    qa.hold=true
    let pads=[],tips=[],balance=[],jumps=[]
    const delta=[]
    const update=a.update
    a.update=function(...args){
      const result=update.apply(this,args)
      for(const [i,l] of this.legs.entries()){
        if(!l.planted||s.intro>.1||s.wall){delta[i]=null;continue}
        const clearance=(x,y,z,node)=>{
          const q=s.p.clone().set(x,y,z).applyMatrix4(node.matrixWorld)
          const ground=land.floor(q.x,q.z,s.p.y+1.08)
          return q.y-land.paving(q.x,q.z,ground)
        }
        const contacts=[]
        for(const x of [-.106,0,.106])for(const z of [-.129,0,.125])
          contacts.push(clearance(x,-.171,z,l.paw))
        pads.push(Math.min(...contacts))
        balance.push(Math.max(...contacts)-Math.min(...contacts))
        tips.push(Math.min(...l.claws.map(({talon})=>clearance(0,-.081,-.253,talon))))
        const now=s.p.clone().setFromMatrixPosition(l.paw.matrixWorld)
        if(delta[i])jumps.push(now.distanceTo(delta[i]))
        delta[i]=now
      }
      return result
    }
    const stats=l=>{
      l=l.map(n=>Math.round(1000*n)).sort((a,b)=>a-b)
      return [l[0],l[Math.floor(l.length*.05)],l[Math.floor(l.length*.5)],l[Math.floor(l.length*.95)],l.at(-1)]
    }
    const cases=[]
    for(const [name,duration,keys] of [
      ['meadow',8.56,{drive:1,steer:.119}],
      ['pavement',10.41,{drive:1}],
      ['sprint',3.75,{drive:1,boost:true}],
      ['pivot',4.37,{steer:-1}],
      ['curve',4.36,{drive:1,steer:.318,boost:true}]
    ]){
      qa.dispatch('return')
      pads=[];tips=[];balance=[];jumps=[];delta.length=0
      qa.step(duration,keys)
      cases.push({name,count:pads.length,pads:stats(pads),tips:stats(tips),tilt:stats(balance),travel:stats(jumps)})
    }
    a.update=update
    return cases
  })
  console.log('grounding (mm min, p5, p50, p95, max)',JSON.stringify(cases))
  for(const t of cases){
    assert(t.count>210)
    assert(Math.abs(t.pads[2])<12&&t.pads[1]>-75&&t.pads[3]<160,JSON.stringify(t))
    if(t.name==='sprint'||t.name==='pavement')assert(t.pads[3]<17&&t.pads[1]>-47,JSON.stringify(t))
    if(t.name==='curve')assert(t.pads[3]<35&&t.pads[1]>-58,JSON.stringify(t))
  }
  await p.evaluate(()=>{
    qa.dispatch('return')
    qa.step(7.1,{drive:1,steer:.119})
  })
  assert(await p.evaluate(()=>qa.state.sliding))
  await p.waitForTimeout(186)
  await snap(filename+'-slip')
  await p.evaluate(()=>{
    qa.dispatch('form1')
    qa.step(1.941,{drive:1})
  })
  assert(await p.evaluate(()=>qa.state.wall?.terrain))
  await p.waitForTimeout(186)
  await snap(filename+'-catch')
}
