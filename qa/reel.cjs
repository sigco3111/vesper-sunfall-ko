const assert=require('node:assert/strict')
async function setup(p){
 const {ride}=await import('./riding.mjs')
 await p.keyboard.press('v')
 await p.evaluate(script=>{
   const play=(0,eval)('('+script+')')
   const {motion,state:s,chase:c,hud,dispatch}=qa
   qa.hold=true
   dispatch('return')
   hud.visibility(true)
   qa.events.length=0
   const smooth=(a,b,k)=>{const f=Math.min(1,Math.max(0,(k-a)/(b-a)));return f*f*(3-2*f)}
   const old=motion.update.bind(motion)
   const reel=qa.reel={tick:-217,samples:[],end:2415}
   motion.update=(dt,input)=>{
     const t=reel.tick++
     Object.assign(input,play(t,qa))
     if(t>=1961){
       const w=smooth(1961,2357,t)
       reel.firstPitch??=c.pitch
       reel.firstYaw??=c.yaw
       c.manual=30
       c.yaw=reel.firstYaw*(1-w)-3.13*w
       c.pitch=reel.firstPitch*(1-w)+.014*w+.079*Math.sin(w*Math.PI)
       c.zoom=1.-.066*w
     }
     old(dt,input)
     if(t%50===0||t===1068)reel.samples.push([t,...s.p.toArray(),s.speed,s.yaw,s.form,s.health].map(x=>+x.toFixed(2)))
   }
   qa.step(.01)
 },ride.toString())
}
module.exports=async({p,snap,filename})=>{
 console.log('codecs',await p.evaluate(()=>['video/mp4;codecs=avc1.4d002a,mp4a.40.2','video/mp4;codecs=avc1.64002a,mp4a.40.2','video/mp4;codecs=avc1.42001f,mp4a.40.2','video/webm;codecs=vp9,opus'].filter(k=>MediaRecorder.isTypeSupported(k))))
 await setup(p)
 for(const t of [-118,104,196,258,321,379,425,479,571,665,723,780,842,984,1119,1210,1303,1380,1450,1578,1643,1724,1773,1824,1940,1970,2052,2156,2310,2410]){
   const result=await p.evaluate(t=>{
     qa.step((t-qa.reel.tick)*.01)
     const {state:s,game}=qa
     return [t,...s.p.toArray(),s.yaw,s.form,s.health,game.count].map(x=>+x.toFixed(2)).join(' ')
   },t)
   console.log(result)
   await p.waitForTimeout(136)
   await snap(filename+'-'+t)
 }
 console.log(await p.evaluate(()=>qa.events.map(e=>e[0]).join(' ')))
 assert(await p.evaluate(()=>qa.game.progress===1&&qa.state.p.z< -383&&qa.state.health>0))
}
module.exports.setup=setup
