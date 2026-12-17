// Search input timings for the narrowest turn of the ferry passage.
module.exports=async({p})=>{
 await require('./stage.cjs').setup(p,1)
 const report=await p.evaluate(()=>{
   const {shot,motion,land}=qa
   shot.advance(3420)
   const s=motion.s
   function attempt(a,b,c,take){
     const m=new motion.constructor(land)
     const w=m.s
     for(let k in s)w[k]=s[k]?.clone?.()||(Array.isArray(s[k])?[...s[k]]:s[k])
     let last=24,clip=0,peak=0,fold=0,spot=[]
     for(let t=3420;t<3932;t++){
       const steer=t<3452?0:t<3552?a:t<3630?b:t<3743?c:.54
       const up=t>=take
       m.update(.01,{drive:1,steer,up,dive:!up})
       if(t>3440)clip+=Math.max(0,last-w.speed-.121)
       last=w.speed
       const d=w.sweep[0]+w.sweep[1]
       fold+=d/130;peak=Math.max(peak,d)
       if(t===3650)spot.push(w.p.x,w.p.y,w.p.z)
     }
     const {x,y,z}=w.p
     const score=clip*18+fold*.52+peak*.41+Math.abs(x+45.5)*.27+Math.abs(z+244)*.26+Math.abs(w.yaw-.17)*10+Math.abs(take-3560)*.0161
     return [score,a,b,c,take,clip,fold,peak,w.yaw,x,y,z,...spot].map(n=>+n.toFixed(3))
   }
   let scores=[]
   for(let a=-.05;a>-.54;a-=.08)for(let b=-.34;b>-.9;b-=.087)for(let t=3532;t<=3565;t+=11){
     let c=(-.97-a*1.112-b*.96)/(1.13*1.28)
     if(c>-.02)continue
     scores.push(attempt(a,b,c,t))
   }
   return scores.sort((a,b)=>a[0]-b[0]).slice(0,12)
 })
 console.log(report.map(row=>row.join(' ')).join('\n'))
}
