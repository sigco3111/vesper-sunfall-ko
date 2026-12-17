const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  const get=async (tag,dur,input={},mode=-1,yaw=null)=> {
   const data=await p.evaluate(([mode,dur,input,yaw])=>{
     const {state:s,chase:c,beast}=qa
     if(mode>=0)qa.dispatch('form'+mode)
     if(yaw!=null){c.yaw=yaw;c.manual=999;c.pitch=.113}
     if(input.roll)qa.dispatch('rightRoll')
     qa.step(dur,input)
     return {p:s.p.toArray(),water:s.water,form:s.form,speed:s.speed,roll:s.roll,sweep:s.sweep,tips:beast.wings.map(w=>w.hook.matrixWorld.elements[13])}
   },[mode,dur,input,yaw])
   console.log(tag,data)
   await p.waitForTimeout(181)
   await snap(filename+'-'+tag)
   return data
  }
  await p.evaluate(()=>{
    qa.hold=true
    qa.hud.visibility(true)
    let s=qa.state
    s.p.set(-20,-.24,-156)
    s.intro=0;s.yaw=0
    qa.chase.reset(s)
    qa.step(.847)
  })
  const idle=await get('stand',.21,{},-1,-1.35)
  const run=await get('sprint',1.79,{drive:1,boost:true})
  await get('splash',.744,{drive:1,boost:true},-1,0)
  await get('spread',.91,{drive:1,steer:-.22},2)
  const lift=await get('lift',1.235,{drive:1})
  await get('bank',.49,{drive:1,dive:true,steer:-.27})
  const skim=await get('skate',.361,{drive:1,dive:true,steer:.34})
  const roll=await get('roll',.536,{drive:1,roll:true})
  const back=await get('recover',.84,{drive:1})
  assert(idle.water&&run.water&&run.speed>11.9&&run.p[2]<idle.p[2]-8)
  assert(lift.form===2&&lift.p[1]>5&&!lift.water)
  assert(skim.p[1]<lift.p[1]&&skim.speed>15)
  assert(Math.abs(skim.sweep[0]-skim.sweep[1])>.12||Math.abs(lift.sweep[0]-lift.sweep[1])>.12)
  assert(roll.p[1]>skim.p[1]+2&&Math.abs(roll.roll)>1.8&&Math.min(...roll.tips)>.15)
  assert(Math.abs(back.roll)<.01&&back.p[1]>3)
}
