module.exports=async({p,snap,filename})=>{
 await snap()
 await p.evaluate(()=>{qa.hold=true;qa.hud.visibility(true);qa.beast.rig.mesh.visible=false})
 for(let [id,x,y,z,tx,ty,tz] of [
  ['rise',26,71,-207,72,100,-324],
  ['orrery',108,154,-291,73,139,-324],
  ['west',-48,62,-265,-112,47,-351],
  ['observatory',106,67,-297,71,73,-328],
  ['kelp',-82,41,-212,-100,20,-285],
  ['city',5,114,-49,-53,63,-279],
  ['observatory2',174,74,-356,79,91,-290]
 ]){
  await p.evaluate(([x,y,z,a,b,c])=>{
    let {camera}=qa.e;camera.position.set(x,y,z);camera.lookAt(a,b,c)
    qa.e.u.uFocus.value.set(a,b,c)
    qa.state.p.set(x,y,z)
  },[x,y,z,tx,ty,tz])
  await p.waitForTimeout(183)
  await snap(filename+'-'+id)
 }
}
