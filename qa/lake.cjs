module.exports=async ({p,snap,filename})=>{
 await p.evaluate(()=>{
   qa.hold=true
   qa.hud.visibility(true)
   qa.state.p.set(-20,-.24,-156)
   qa.state.intro=0;qa.state.yaw=0
   qa.chase.reset(qa.state)
   qa.chase.yaw=-1.35;qa.chase.manual=999;qa.chase.pitch=.137
   qa.step(.8)
 })
 for(const enabled of [true,false]){
   const stats=await p.evaluate(async active=>{
     const {e}=qa
     if(!active)e.reflectLake=()=>{e.u.uMirrorStrength.value=0}
     let last=0
     const times=[],tris=[],calls=[]
     for(let i=0;i<108;i++){
       const t=await new Promise(requestAnimationFrame)
       if(i>15){times.push(t-last);tris.push(e.tris);calls.push(e.calls)}
       last=t
     }
     const q=(list,k=.5)=>list.sort((a,b)=>a-b)[Math.floor(list.length*k)]
     return [q(times),q(times,.95),q(tris),q(calls)]
   },enabled)
   console.log('Mirror',enabled,stats)
   await snap(filename+(enabled?'-on':'-off'))
 }
}
