// Exposed canyon faces, the gap between the two sides of the pilgrim
// road and the ledges around the waterfalls. No camera path interpolation.
module.exports=async({p,snap,filename})=>{
  const frames=(process.env.FRAMES||'').split(' ').filter(Boolean)
  await p.evaluate(k=>{
    qa.hold=true;qa.e.setQuality(k)
    qa.dispatch('return');qa.step(1.221)
    qa.hud.visibility(true)
  },+(process.env.QUALITY||2))
  for(const view of [
    ['gap',-5.6,23.17,-46.64,1.23,17.84,-58.97,57],
    ['ravine',-6.78,8.42,-50.44,6.89,23.93,-51.771,67],
    ['fault',-7,12.7,-52.07,-11.43,16.,-56.623,63],
    ['scramble',-18.4,7.35,-148.1,-7.6,12.81,-166.3,61],
    ['channel',-21.03,3.49,-179.31,-28.13,6.97,-219.32,63],
    ['pools',-33.72,15.,-75.49,-55.22,29.04,-88.23,58],
    ['upper',-61.2,61.8,-78.37,-55.45,61.7,-89.44,68],
    ['plateau',-15.35,91.41,-44.07,-61.99,57.92,-93.11,54],
    ['rock',-32.472,21.67,-91.441,-39.671,25.147,-94.147,52],
    ['marble',-83.21,25.36,-193.04,-112.39,51.92,-182.24,67],
    ['spine',-122.74,59.42,-242.81,-78.12,34.,-244.,62],
    ['wold',3.8,71.68,-29.22,7.52,26.84,-89.12,55],
    ['glen',6.3,40.68,-28.1,-23.44,24.95,-85.49,52],
    ['launch',9.31,32.16,-48.31,1.34,22.68,-42.94,68],
    ['creek',-16.5,2.07,-47.6,-4.17,1.58,-50.41,59],
    ['reach',-34.99,11.46,-206.36,-29.31,13.72,-199.7,69],
    ['estuary',-82.56,2.17,-232.49,-129.5,5.83,-268.7,54],
  ]){
    if(frames.length&&!frames.includes(view[0]))continue
    await p.evaluate(([label,x,y,z,tx,ty,tz,fov])=>{
      const {camera:c,u}=qa.e
      c.position.set(x,y,z)
      c.lookAt(tx,ty,tz)
      c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
      u.uFocus.value.copy(c.position).addScalar(.14)
      qa.state.p.copy(c.position)
      u.uPlayer.value.copy(c.position)
      qa.meadow.update(qa.state.p,true)
    },view)
    await p.waitForTimeout(196)
    await snap(filename+'-'+view[0])
  }
}
