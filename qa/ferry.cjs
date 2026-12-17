module.exports=async({p,filename,snap})=>{
  await p.evaluate(()=>{qa.hold=true;qa.hud.visibility(true);qa.beast.rig.mesh.visible=false})
  for(let [tag,x,y,z,tx,ty,tz] of [
    ['shore',-71,13,-209,-80,6,-259],
    ['air',-15,68,-205,-82,7,-245],
    ['mask',-62,7,-220,-60,5,-245],
    ['port',-76,8,-292,-86,7,-233],
    ['close',-73,13,-229,-69,7,-255],
    ['tail',-136,17,-225,-113,12,-267],
  ]){
    await p.evaluate(([x,y,z,tx,ty,tz])=>{
      const c=qa.e.camera
      c.position.set(x,y,z);c.lookAt(tx,ty,tz)
      qa.state.p.set(x,y,z)
      qa.e.u.uFocus.value.copy(c.position)
    },[x,y,z,tx,ty,tz])
    await p.waitForTimeout(153)
    await snap(filename+'-'+tag)
  }
}
