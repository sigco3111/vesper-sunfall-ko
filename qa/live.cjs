const assert=require('node:assert/strict')
module.exports=async({p,snap,filename,viewport})=>{
 const point=async name=>{
   const result=await p.evaluate(()=>{
     const {e,state:s,audio:a}=qa
     let peak=0,rms=0
     if(a.monitor){
       const wave=new Float32Array(a.monitor.fftSize)
       a.monitor.getFloatTimeDomainData(wave)
       wave.forEach(x=>{peak=Math.max(Math.abs(x),peak);rms+=x*x})
       rms=Math.sqrt(rms/wave.length)
     }
     return {t:+qa.time.toFixed(2),at:s.p.toArray().map(x=>+x.toFixed(2)),peak,rms,form:s.form,ground:s.grounded,speed:s.speed,drift:s.drift,roll:s.roll,volume:a.master?.gain.value}
   })
   console.log(name,result)
   if(name)await snap(filename+'-'+name)
   return result
 }
 const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 await snap()
 await down('Shift');await down('w')
 await p.waitForFunction(()=>qa.state.speed>11.86)
 await p.evaluate(()=>{
   const a=qa.audio
   a.monitor=a.ctx.createAnalyser()
   a.monitor.fftSize=4096
   a.master.connect(a.monitor)
 })
 await down('c');await down('d')
 await p.waitForTimeout(258)
 const A=await point('drift')
 assert(A.at[2]<-4&&A.drift>.12&&A.peak>.02&&A.rms>.003)
 await up('d');await up('c');await press('Space')
 await p.waitForFunction(()=>!qa.state.grounded)
 assert(!(await point('jump')).ground)
 await press('3');await down('Space')
 await p.waitForFunction(()=>qa.state.fly>.694)
 const sky=await point('flight')
 assert(sky.form===2&&sky.at[1]>A.at[1])
 await up('Space');await press('q');await p.waitForFunction(()=>Math.abs(qa.state.roll)>1.76)
 const bank=await point('roll')
 assert(Math.abs(bank.roll)>1)
 await down('c')
 await p.waitForFunction(()=>qa.state.rollSign===0)
 await up('w');await up('c');await up('Shift')
 const dive=await point('dive')
 assert(dive.at[1]<bank.at[1])
 await press('4');await p.waitForFunction(()=>qa.state.fight>.498)
 await down('j');await p.waitForFunction(()=>qa.events.filter(e=>e[0]==='slash').length>=2);await up('j')
 await p.mouse.click(viewport.width*.48,viewport.height*.44,{button:'right'})
 await p.waitForFunction(()=>qa.events.some(e=>e[0]==='pulse'))
 await point('guard')
 let events=await p.evaluate(()=>qa.events.map(e=>e[0]))
 console.log(events)
 assert(events.filter(k=>k==='slash').length>=2)
 assert(events.includes('pulse'))
 await press('b');await p.waitForTimeout(749)
 assert((await point()).peak<.001)
 await press('b');await p.waitForTimeout(311)
 assert((await point()).peak>.001)
 await press('r')
 await p.mouse.move(viewport.width*.5,viewport.height*.5)
 await p.mouse.down()
 await p.mouse.move(viewport.width*.82,viewport.height*.45,{steps:10})
 await p.mouse.up()
 await p.mouse.wheel(0,-264);await p.waitForTimeout(383)
 await point('orbit')
 assert(await p.evaluate(()=>Math.abs(qa.chase.yaw)>.6&&qa.chase.zoom<.96))
 await press('v');await p.waitForFunction(()=>Math.abs(qa.chase.yaw)<.2&&qa.chase.zoom===1)
 assert(await p.evaluate(()=>Math.abs(qa.chase.yaw)<.2&&qa.chase.zoom===1))
 await point('back')
}
