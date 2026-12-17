module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>qa.manual=true)
 await snap(filename)
 let report=await p.evaluate(()=>{const r=qa.beast.rig;return [r.parts,r.bones.length,r.mesh.geometry.index.count/3]})
 console.log('Parts, joints, triangles',report)
 for(let [tag,x,y,z,tx,ty,tz] of [
   ['front',3.91,2.78,-5.98,0,1.65,-.38],
   ['side',6.04,1.88,.121,0,1.669,.22],
   ['back',0,3.7,7.9,0,2.62,0],
   ['head',1.695,2.35,-3.243,0,2.153,-2.019],
 ]){
    await p.evaluate(([x,y,z,tx,ty,tz])=>{
      const {e,state,p}=qa
      state.q.identity()
      e.camera.position.set(x,p.y+y,z)
      e.camera.lookAt(tx,p.y+ty,tz)
    },[x,y,z,tx,ty,tz])
    await p.waitForTimeout(150)
    await snap(filename+'-'+tag)
 }
}
