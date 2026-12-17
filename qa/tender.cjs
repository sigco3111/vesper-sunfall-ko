module.exports=async({p,snap,filename})=>{
 await snap()
 await p.evaluate(()=>{qa.hold=true;qa.hud.visibility(true);qa.beast.rig.mesh.visible=false})
 for(let [name,x,y,z,px,py,pz] of [
  ['profile',78,55,-43,56,55,-99],
  ['head',23,61,-67,57,60,-100],
  ['mask',43,55,-74,53,57,-100],
  ['above',75,137,-45,66,42,-101],
  ['west',-33,51,-81,60,49,-98],
  ['near',11,47,-38,55,54,-100]
 ]){
   await p.evaluate(([x,y,z,px,py,pz])=>{
    const {camera:c,u}=qa.e
    c.position.set(x,y,z);c.lookAt(px,py,pz)
    u.uFocus.value.set(px,py,pz)
   },[x,y,z,px,py,pz])
   await p.waitForTimeout(157)
   await snap(filename+'-'+name)
 }
}
