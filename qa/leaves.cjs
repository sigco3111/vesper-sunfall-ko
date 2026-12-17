const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
  await p.evaluate(()=>{qa.hold=true;qa.hud.visibility(true);qa.dispatch('return');qa.step(.431)})
  const status=async(tag,time,input={},action)=>{
    const out=await p.evaluate(([time,input,action])=>{
      const {effects:{litter:m},e,beast:a,state:s}=qa
      if(action)qa.dispatch(action)
      qa.step(time,input)
      let rest=0,error=0,courtyard=0,deckError=0
      const terraces=qa.land.solids.filter(s=>s.slab)
      for(const [key,cell] of m.cells){
        rest+=cell.size
        for(const {p,key:k} of cell){
          const natural=qa.land.planting(p.x,p.z,p.clone())
          let y=qa.land.paving(p.x,p.z,natural)
          // Verify the local bed without relying on the terrace query or
          // its spatial index. A stranded leaf over a missing tile must fail.
          for(const t of terraces){
            const x=(p.x-t.x)*t.c-(p.z-t.z)*t.s,z=(p.z-t.z)*t.c+(p.x-t.x)*t.s
            if(t.circle?x*x+z*z<=t.rx*t.rx:Math.abs(x)<=t.rx&&Math.abs(z)<=t.rz)y=Math.max(y,t.y+t.slab(x,z))
          }
          const raised=y>natural+.224
          if(raised)courtyard++
          if(k!==key||p.y-y>.015||p.y<y||!Number.isFinite(p.length())){
            if(raised)deckError++
            error++
          }
        }
      }
      const c=e.camera
      c.position.copy(s.p);c.position.x-=3.128;c.position.y+=.621;c.position.z+=2.71
      const aim=s.p.clone();aim.y+=.51
      c.lookAt(aim);e.u.uFocus.value.copy(aim)
      c.fov=52;c.updateProjectionMatrix();c.updateMatrixWorld()
      return {rest,error,courtyard,deckError,total:m.total,active:m.active.size,p:s.p.toArray()}
    },[time,input,action])
    console.log(tag,out)
    assert.equal(out.error,0)
    assert(out.courtyard>1000)
    assert.equal(out.rest+out.active,out.total)
    await p.waitForTimeout(165)
    await snap(filename+'-'+tag)
    return out.active
  }
  assert.equal(await status('idle',.31),0)
  const disturbed=await status('walk',1.43,{drive:1})
  const sprint=await status('rush',1.21,{drive:1,boost:true})
  assert(sprint+disturbed>2)
  await p.evaluate(()=>{qa.dispatch('return');qa.step(3.78)})
  const flight=await status('wings',1.134,{},'form2')
  assert(flight>17)
  assert.equal(await status('rest',3.74),0)
  await p.evaluate(()=>{
    const {state:s,motion,land,beast}=qa
    motion.reset()
    const t=land.solids.find(b=>b.name==='Streetcar')
    s.p.set(t.x+54.12*t.c,t.base+.026,t.z-54.12*t.s)
    s.yaw=-Math.PI*.5-t.yaw
    s.q.setFromAxisAngle(s.p.clone().set(0,1,0),-s.yaw)
    beast.resetFeet()
    qa.step(1.226)
  })
  const market=await status('market',2.35,{drive:1,boost:true})
  assert(market>0)
  await status('square',4.61)
}
