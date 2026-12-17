const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 const read=()=>p.evaluate(()=>{
   let a=qa.effects.prints.across,r=qa.effects.prints.seat
   let count=0,climb=0
   for(let i=0;i<a.count;i++)if(r.getW(i)>0){count++;if(a.getW(i)===1)climb++}
   return {count,climb,time:qa.time}
 })
 const shot=async name=>{await p.waitForTimeout(189);await snap(filename+'-'+name)}
 const examine=async (tag,which)=>{
   console.log(tag,await p.evaluate(which=>{
     const {e,effects,hud}=qa,{seat}=effects.prints
     const t=e.camera.position.clone().fromBufferAttribute(seat,which)
     const eye=t.clone()
     if(which===4){eye.y+=3.15;eye.z+=1.12}else{eye.z+=3.98;eye.x-=1.81}
     e.camera.position.copy(eye)
     e.camera.lookAt(t);e.camera.updateMatrixWorld()
     e.u.uFocus.value.copy(t);hud.visibility(true)
     return [eye.toArray(),t.toArray(),seat.getW(which)]
   },which))
   await shot(tag)
   await p.evaluate(()=>qa.hud.visibility(false))
 }
 await p.evaluate(()=>{
  qa.hold=true;qa.chase.pitch=.74;qa.chase.manual=99;qa.step(3.92,{drive:1})
 })
 await shot('tread')
 assert((await read()).count>6)
 await p.evaluate(()=>{qa.chase.yaw=.15;qa.chase.pitch=1.1;qa.step(.37)})
 await shot('print')
 await examine('soil',4)
 await p.keyboard.press('r')
 assert.equal((await read()).count,0)
 await p.evaluate(()=>{
   qa.step(4.136,{drive:1,boost:true})
   qa.dispatch('jump')
   qa.step(2.207,{drive:1,boost:true})
   qa.dispatch('form1')
   qa.step(6.112,{drive:1,boost:true})
 })
 await shot('claw')
 const samples=await read()
 console.log('sampled contacts',samples)
 assert(samples.climb>1)
 await p.evaluate(()=>{qa.chase.yaw=-.12;qa.chase.pitch=.37;qa.chase.manual=999;qa.step(.497,{drive:1})})
 await shot('wall')
 await examine('stone',samples.count-4)
}
