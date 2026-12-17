const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(()=>{
   qa.hold=true
   let s=qa.state
   s.p.set(-84.51,-.24,-227.51)
   s.yaw=.2832;s.intro=0
   qa.chase.reset(s);qa.step(.67)
   qa.dispatch('form1')
   qa.lakeSide={gap:99,peak:0,plates:false}
 })
 let height=0
 for(let i=0;i<8;i++){
   const result=await p.evaluate(i=>{
     let s=qa.state
     let grounded=false
     for(let j=0;j<96;j++){
       if(s.p.y>15.47&&s.grounded&&!s.crest&&!s.wall)grounded=true
       const old=s.p.clone()
       qa.step(.01,{drive:grounded?0:1,boost:true})
       const out=qa.lakeSide
       out.peak=Math.max(out.peak,s.p.distanceTo(old))
       if(s.wall?.solid?.profile)out.plates=true
       if(s.p.y<5.8){
         const local=s.p.clone().sub(qa.env.ferry).applyAxisAngle(s.p.clone().set(0,1,0),1.854)
         out.gap=Math.min(out.gap,local.x)
       }
     }
     return [s.p.y,s.p.toArray(),s.wall?.solid?.name,!!s.crest,s.grounded,qa.events.splice(0).map(x=>x[0])]
   },i)
   height=Math.max(height,result[0])
   console.log(result)
   await p.waitForTimeout(119)
   if(i%2===0||i===7)await snap(filename+'-'+i)
 }
 assert(height>15.4,'could not reach the promenade')
 const result=await p.evaluate(()=>qa.lakeSide)
 console.log('Waterline clearance',result)
 assert(result.plates&&result.gap>10.61,'skipped the hull on the way to the balcony')
 assert(result.peak<.107,'abrupt translation on a climb')
 const h=await p.evaluate(()=>{qa.dispatch('form2');qa.step(3.015,{drive:1,up:true});return qa.state.p.y})
 assert(h>32.,'launch blocked')
 await p.waitForTimeout(198)
 await snap(filename+'-launch')
}
