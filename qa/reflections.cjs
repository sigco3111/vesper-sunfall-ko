const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>{
   qa.hold=true
   qa.state.intro=0
   qa.chase.yaw=1.93;qa.chase.pitch=.112;qa.chase.manual=999;qa.step(.954)
   qa.dispatch('photo')
 })
 await p.keyboard.press('q');await p.keyboard.press('q')
 await p.keyboard.press('e');await p.keyboard.press('e');await p.keyboard.press('e')
 await p.keyboard.press('h')
 await p.waitForTimeout(650)
 await snap(filename+'-on')
 await p.evaluate(()=>{
   qa.e.origProbe=qa.e.reflectArmor
   qa.e.reflectArmor=function(){this.u.uLocalReflection.value=0}
 })
 await p.waitForTimeout(110)
 await snap(filename+'-off')
 await p.keyboard.press('Escape')
 const run=on=>p.evaluate(async on=>{
   const {e}=qa
   const next=()=>new Promise(requestAnimationFrame)
   const disable=function(){this.u.uLocalReflection.value=0}
   e.reflectArmor=on?e.origProbe:disable
   qa.dispatch('return')
   qa.dispatch('form2');qa.step(2.41,{up:true})
   let face=e.face,n=0,draws=0,tri=0
   const times=[]
   let before=await next()
   for(let i=0;i<180;i++){
     qa.step(.015,{boost:true,drive:1,steer:.14})
     const now=await next()
     if(i>8)times.push(now-before)
     if(e.face!==face)n++
     face=e.face
     draws+=e.calls;tri+=e.tris
     before=now
   }
   times.sort((a,b)=>a-b)
   return {on,refreshed:n,meanTris:Math.round(tri/180),calls:Math.round(draws/180),ms:[times[85],times[161],times.reduce((a,b)=>a+b)/times.length],travel:qa.p.toArray()}
 },on)
 const a=await run(false),b=await run(true)
 console.log(a,b)
 assert(b.refreshed>60)
}
