// Inspect supporting pads against the actual field on turns at speed.
module.exports=async({p})=>{
  const cases=await p.evaluate(()=>{
    const {land,beast:a,state:s}=qa
    qa.hold=true
    const before=a.update
    const fails=[]
    let frame=0
    a.update=function(...args){
      const result=before.apply(this,args)
      frame++
      for(const [i,l] of this.legs.entries()){
        if(!l.planted||s.intro>.1||s.wall)continue
        const h=(x,z)=>land.paving(x,z,land.floor(x,z,s.p.y+1.08))
        const contacts=[]
        const p=s.p.clone().set(0,-.171,0).applyMatrix4(l.paw.matrixWorld)
        for(const x of [-.106,0,.106])for(const z of [-.129,0,.125]){
          const q=s.p.clone().set(x,-.171,z).applyMatrix4(l.paw.matrixWorld)
          contacts.push(q.y-h(q.x,q.z))
        }
        const gap=Math.min(...contacts)
        if(gap>.095||gap<-.067){
          const aim=l.paw.position
          const strut=aim.distanceTo(l.hip.position)
          const limit=l.a+l.b+l.c-.017
          const y=land.planting(p.x,p.z,p.clone())
          const pitched=s.p.clone().set(0,1,0).applyQuaternion(s.q)
          const disp=p.clone().sub(l.contact)
          const f=x=>+x.toFixed(3)
          fails.push([frame,i,...p.toArray().map(f),...[
            gap,p.y-y,p.y-h(p.x,p.z),aim.y,aim.y-l.localFoot.y,limit-strut,disp.y,
            Math.hypot(disp.x,disp.z),pitched.y,a.tuck,a.bound
          ].map(f)])
        }
      }
      return result
    }
    let curved=[],slope=[]
    for(const [time,keys] of [[4.36,{drive:1,steer:.318,boost:true}],[8.56,{drive:1,steer:.119}]]){
      qa.dispatch('return')
      frame=0
      qa.step(time,keys)
      if(keys.boost)curved=fails.splice(0)
      else slope=fails.splice(0)
    }
    a.update=before
    return {curved,slope}
  })
  console.log('frame leg pad x y z gap soil paving aim.y offset slack drift tilt tuck bound')
  for(const [route,samples] of Object.entries(cases)){
    console.log(route,samples.length)
    for(const sample of samples)console.log(sample.join(' '))
  }
}
