const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(()=>{
   qa.hold=true
   qa.hud.visibility(true)
   const s=qa.state
   s.p.set(-54,31,-73)
   s.intro=0;s.yaw=0
   qa.chase.reset(s)
   qa.dispatch('form2')
   qa.step(1.17)
 })
 const move=async(name,t,drive,view=null,boost=false)=>{
   const result=await p.evaluate(([t,drive,view,boost])=>{
     const {state:s,e,effects,beast}=qa
     const {spill}=effects
     qa.step(t,{drive,boost})
     if(view){
       const eye=e.camera
       eye.position.set(...view.slice(0,3))
       eye.lookAt(...view.slice(3))
       eye.updateMatrixWorld()
       e.u.uFocus.value.copy(s.p)
     }
     const wings=beast.wings.map(w=>+spill.levels[w.hook.idInRig].toFixed(3))
     return {t:+qa.time.toFixed(2),p:s.p.toArray().map(x=>+x.toFixed(2)),v:+s.speed.toFixed(2),wings,
       climb:s.cliff,water:s.water,pour:s.downpour,
       yaw:s.yaw,wet:spill.levels.filter(x=>x>.1).length,spray:+s.spray.toFixed(3),marks:spill.indices.length,
       droplets:effects.fx.filter(f=>f.kind===6).length,head:spill.levels[beast.head.skull.idInRig]}
   },[t,drive,view,boost])
   console.log(name,JSON.stringify(result))
   await p.waitForTimeout(137)
   await snap(filename+'-'+name)
   return result
 }
 const dry=await move('dry',.514,1)
 await move('approach',.673,1)
 const hit=await move('pass',.443,1)
 await move('side',.04,0,[-45,42,-77,-54,40,-89])
 await move('rock',.06,0,[-54,43,-99,-54,40,-88])
 await move('wake',.26,-1,[-54,40,-68,-54,37,-91])
 await p.evaluate(()=>{qa.dispatch('form1')})
 const wet=await move('drops',.44,1)
 const wall=await move('body',1.173,1)
 await move('lip',4.86,1,null,true)
 const above=await move('top',2.53,1,null,true)
 assert.equal(dry.wet,0)
 assert(hit.wet>36&&hit.droplets>4&&hit.marks>40&&hit.spray>.19&&hit.pour>.16)
 assert(wet.wet>21)
 assert(wall.climb&&above.p[1]>64)
 await p.evaluate(()=>{qa.dispatch('return');qa.step(.32)})
 const back=await move('return',.1,0)
 assert.equal(back.wet+back.marks,0)
 await p.evaluate(()=>{
   const s=qa.state
   s.p.set(-54,31,-82.6);s.yaw=Math.PI*.5;s.intro=0
   qa.chase.reset(s)
   qa.dispatch('form2')
 })
 const wing=await move('brush',2.72,0)
 await move('shoulder',.13,0,[-43,42,-78,-54,41,-84])
 await p.evaluate(()=>qa.step(1.01,{steer:1}))
 const exit=await move('drying',1.62,1)
 const dried=await move('out',9,0)
 assert(wing.wings[0]>.25&&wing.wings[1]===0&&wing.head===0&&wing.pour===0)
 assert(exit.marks===0&&exit.wet>0&&dried.wet===0)
}
