// Look through a near bough, toward the light, and across the valley.
module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>{
  qa.hold=true
  qa.e.setQuality(3)
  qa.step(.923)
 })
 await p.waitForTimeout(284)
 await snap(filename+'-start')
 for(const [name,x,y,z,tx,ty,tz,angle] of [
   ['limb',6.9,3.7,-2.1,12.39,5.,-6.5,55],['sun',-9.4,4.2,-2.89,-13,6.2,-5.6,59],
   ['green',5.4,4.26,-4.74,12.1,5.6,-6.01,42],
   ['branches',-9.67,6.3,-3.78,-13,6.47,-6.14,47],
   ['side',-3,3.2,5,9.8,3.2,-6.5,49],
   ['grove',-16.,11.36,3.18,-10,6.2,-5.,64]
 ]){
  await p.evaluate(([x,y,z,tx,ty,tz,angle])=>{
   const {camera:c,u}=qa.e
   qa.hud.visibility(true)
   const y0=qa.p.y
   c.position.set(x,y0+y,z)
   c.lookAt(tx,y0+ty,tz);c.fov=angle;c.updateProjectionMatrix();c.updateMatrixWorld()
   u.uFocus.value.copy(c.position).addScalar(.15)
  },[x,y,z,tx,ty,tz,angle])
  await p.waitForTimeout(146)
  await snap(filename+'-'+name)
 }
}
