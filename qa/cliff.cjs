const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(()=>{
   const {state:s,land,beast}=qa
   qa.hold=true
   s.p.set(2,land.floor(2,-51),-51)
   s.intro=0
   s.q.identity()
   qa.chase.reset(s);beast.resetFeet()
   qa.step(.42)
 })
 async function step(tag,n,drive,steer=0,boost=false){
   console.log(tag,await p.evaluate(([d,k])=>{
     qa.step(d,k)
     const {state:s}=qa
     return [s.p.toArray().map(x=>x.toFixed(2)),s.form,s.yaw.toFixed(3),s.pitch.toFixed(3),s.wall?.terrain,qa.chase.limit.toFixed(3)]
   },[n,{drive,steer,boost}]))
   await p.waitForTimeout(112)
   await snap(filename+'-'+tag)
 }
 await step('water',.94,1)
 await p.keyboard.press('2')
 await step('latch',.39,1)
 await step('climb',4.27,1)
 await step('rest',.72,0)
 assert(await p.evaluate(()=>qa.state.wall?.terrain))
 await p.evaluate(()=>{qa.chase.drag(-196,126,true)})
 await step('orbit',.94,0)
 await step('side',1.21,0,1)
 await p.keyboard.press('v')
 await step('up',3.16,1,0,true)
 await step('top',2.38,1,0,true)
 assert(await p.evaluate(()=>!qa.state.wall&&qa.state.grounded&&qa.state.p.y>24.39),'missed the crest')
 await step('run',.33,1)
 await p.keyboard.press('3')
 await step('launch',2.374,1)
}
