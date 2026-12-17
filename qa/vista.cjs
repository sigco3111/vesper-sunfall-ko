module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>qa.manual=true)
 for(let [tag,x,y,z,tx,ty,tz] of [
   ['sky',0,70,7,-70,90,-172],
   ['aerial',67,196,57,-12,12,-153],
   ['trail',2,42,-26,-2,32,-65],
   ['water',-15,6,-127,-51,34,-90],
   ['turn',0,48,-7,18,46,14]
 ]){
    await p.evaluate(o=>{
      const {e}=qa
      e.camera.position.set(...o.slice(0,3))
      e.camera.lookAt(...o.slice(3))
      e.u.uPlayer.value.copy(e.camera.position)
    },[x,y,z,tx,ty,tz])
    await p.waitForTimeout(200)
    await snap(filename+'-'+tag)
 }
}
