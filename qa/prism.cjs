const assert=require('node:assert/strict')
// Walk the camera around a whole cycle while holding one instant of day.
module.exports=async({p,snap,filename})=>{
 const want=(process.env.FRAMES||'').split(' ').filter(Boolean)
 await p.evaluate(level=>{
   qa.hold=true;qa.e.setQuality(level)
   qa.hud.visibility(true);qa.step(.786)
 },+(process.env.QUALITY||2))
 for(const shot of [
    ['idle',2.67,2.15,7.981,.0,2.21,0,44,0,18],
    ['cradle',-2.41,2.06,3.083,-.21,.641,.619,56,0,18],
    ['iris',1.9,3.977,3.68,0,3.49,0,56,0,18],
    ['tilt',2.41,3.164,3.083,0,.641,0,56,.312,14],
    ['unroll',2.41,3.164,3.083,0,.461,0,56,.393,13],
    ['flower',.42,6.789,.7,0,0,0,47,.801,4],
    ['beam',3.361,1.,6.413,0,4.72,0,72,1,5.6],
    ['moon',-.689,.63,6.97,0,4.336,0,76,1,16],
    ['over',-1.746,1.42,6.91,.1,3.52,0,68,.46,9.219],
 ]){
   if(want.length&&!want.includes(shot[0]))continue
   const status=await p.evaluate(([label,x,y,z,tx,ty,tz,fov,charge,dist])=>{
      const {camera:c,u}=qa.e
      const site=qa.env.sites[0],b=site.base
      qa.e.sky=label==='moon'?2:1
      qa.state.p.set(b.x,b.y,b.z+dist)
      u.uPlayer.value.copy(qa.state.p)
      site.energy=charge
      c.position.set(b.x+x,b.y+y,b.z+z)
      c.lookAt(b.x+tx,b.y+ty,b.z+tz)
      c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
      u.uFocus.value.copy(c.position).addScalar(.148)
      return {rig:site.rig.bones.length,parts:site.rig.parts}
    },shot)
    assert(status.rig>=21)
    await p.waitForTimeout(276)
    await snap(filename+'-'+shot[0])
 }
}
