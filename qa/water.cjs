module.exports=async({p,snap,filename})=>{
 await snap()
 await p.evaluate(()=>{qa.hold=true;qa.hud.visibility(true);qa.beast.rig.mesh.visible=false})
 for(const [label,x,y,z,dx,dy,dz] of [
  ['mirror',-9,3,-47,-50,10,-127],
  ['channel',-55,2,-251,-49,9,-360],
  ['arch',46,3,-161,80,9,-138],
  ['sluice',-53,69,-85,-53,67,-106],
  ['reservoir',-18,2.55,-177,-40,16,-277],
  ['shoal',-17,12,-54,-21,0,-83],
  ['drop',-19,28,-66,-64,26,-87],
  ['pool',-46,12,-64,-60,9,-90],
  ['above',-64,117,-62,-52,5,-99],
  ['rift',-21,47,-26,-26,16,-87]
 ]){
   await p.evaluate(([x,y,z,dx,dy,dz])=>{
    const {camera:c,u}=qa.e
    c.position.set(x,y,z);c.lookAt(dx,dy,dz)
    u.uFocus.value.set(dx,dy,dz)
    qa.state.p.set(x,y,z)
   },[x,y,z,dx,dy,dz])
   await p.waitForTimeout(218)
   await snap(filename+'-'+label)
 }
}
