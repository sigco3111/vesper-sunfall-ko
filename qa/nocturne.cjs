const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 const shot=async tag=>{await p.waitForTimeout(249);await snap(filename+'-'+tag)}
 await p.evaluate(()=>{qa.hold=true;qa.e.sky=2;qa.step(.43)})
 await shot('moon')
 assert.equal(await p.evaluate(()=>qa.e.u.uNight.value),1)
 await p.evaluate(()=>{
   qa.dispatch('form2')
   qa.step(2.46,{drive:1,up:true})
   qa.chase.pitch=-.244;qa.chase.manual=12
   qa.step(.437,{up:true})
 })
 await shot('air')
 await p.evaluate(()=>{
   qa.chase.yaw=1.92;qa.chase.pitch=-.193;qa.step(2,{drive:1})
 })
 await shot('aurora')
 await p.evaluate(()=>{
   qa.chase.yaw=.39;qa.chase.pitch=.38;qa.step(.52)
 })
 await shot('city')
 await p.evaluate(()=>{
   qa.dispatch('return')
   qa.state.p.set(-20,-.24,-156)
   qa.state.yaw=0;qa.state.intro=0;qa.chase.reset(qa.state);qa.beast.resetFeet()
   qa.step(1.4)
   qa.step(1.18,{drive:1,boost:true})
 })
 await shot('stream')
 await p.evaluate(()=>{qa.e.sky=1})
 await shot('daylight')
 assert.equal(await p.evaluate(()=>qa.e.u.uNight.value),0)
}
