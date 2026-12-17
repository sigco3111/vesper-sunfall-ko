const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(x=>{
   const {state:s,env,chase}=qa
   qa.hold=true;qa.hud.visibility(true)
   const up=s.p.clone().set(0,1,0)
   s.p.set(x,-2.21,42).applyAxisAngle(up,1.84).add(env.tender)
   s.yaw=-1.84;s.q.setFromAxisAngle(up,1.84);s.intro=0;s.grounded=false
   chase.reset(s);qa.beast.resetFeet()
   qa.step(1.54)
 },+(process.env.LINE??-3.21))
 let t=0,near=-1
 for(const [name,time] of [['land',.676],['trail',3.197],['approach',4.197],['clutch',5.193],['wall',6.696],['high',8.104],['crest',8.722],['shoulder',9.421],['nape',10.43],['top',11.77],['sight',13.3],['rim',14.73],['table',15.804]]){
   const data=await p.evaluate(([dt,form,side])=>{
     const {state:s,env,chase,e,game}=qa,up=s.p.clone().set(0,1,0)
     const local=p=>p.clone().sub(env.tender).applyAxisAngle(up,-1.84).toArray().map(x=>+x.toFixed(2))
     if(form)qa.dispatch('form1')
     let d=0
     for(let i=0;i<Math.round(dt*100);i++){
       const last=s.p.clone()
       qa.step(.01,{drive:1})
       d=Math.max(d,s.p.distanceTo(last))
     }
     if(side){
       const dir=s.p.clone().set(-8.,3.28,-2.).applyAxisAngle(up,1.84)
       e.camera.position.copy(s.p).add(dir);e.camera.lookAt(s.p.clone().addScaledVector(up,1.247));e.camera.updateMatrixWorld()
     }
     return {d:+d.toFixed(3),p:local(s.p),eye:local(e.camera.position),near:game.nearLog,w:!!s.wall}
   },[time-t,name==='clutch',!!process.env.SIDE])
   console.log(name,JSON.stringify(data))
   t=time;near=data.near
   await p.waitForTimeout(167)
   await snap(filename+'-'+name)
 }
 assert.equal(near,0,'unable to reach archive from the back')
}
