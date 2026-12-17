module.exports=async({p,snap,filename})=>{
  await p.evaluate(level=>{
    qa.hold=true;qa.e.setQuality(level)
    qa.hud.visibility(true);qa.beast.rig.mesh.visible=false
    qa.dispatch('return');qa.step(.91);qa.hud.visibility(true)
    if(qa.e.sky!==0)qa.e.sky=1
  },+(process.env.QUALITY||2))
  if(process.env.NIGHT)await p.evaluate(()=>qa.e.sky=2)
  const wanted=(process.env.FRAMES||'').split(' ').filter(Boolean)
  for(const shot of [
    ['crane',-51,1,24,0,-9,17,56],
    ['fair',51,1,27,0,-13,24,66],
    ['water',-39,-54,49,0,-24,41,64],
    ['aft',9,-22,89,0,-26,42,58],
    ['mooring',15,-35,66,5,-32,42,67],
    ['lower',21,-47,53,13,-33,37,61],
    ['anchor',8,-52,63,12,-47,43,66],
    ['cliff',35,-48,42,12,-35,34,65],
    ['bay',37,-38,66,8,-27,42,61],
    ['belly',16,-53,31,8,-26,41,67],
    ['mane',-9.,12.436,24,0,5,11,57],
    ['whorl',-28.,-6.,15.,-14.,-11.,16.,61],
    ['bone',-12.,-1.,-8.,-4.,0.,-4.,57],
    ['orbit',-9.431,-2.1,-6.216,-5.,-2.2,-5.,53],
    ['optic',-10.42,-2.,.88,-6.,.55,3.,52],
    ['lock',28.,-12.,18.,16.,-11.,16.,57],
    ['iris',-15.,2.4,0.,-6.,1.,3.,55],
    ['solar',-15.,15.,-12.,-3.,10.,1.,58],
    ['snip',-1.,4.,-25.,0.,-.5,-9.,56],
    ['pendant',16.,9.,-31.,2.,-.5,-10.,64],
    ['hind',-27,-26,67,-9,-24,37,63],
    ['hull',-28,-1,63,-9,-21,32,64],
    ['stern',-11,-6,56,0,-19,36,59],
    ['end',-12,-16,64,0,-22,42,59],
    ['winch',0,-23,63,0,-24,47,59],
    ['lines',10,-31,59,0,-25,51,53],
    ['drum',-5,-25,56,0,-25,49,64],
    ['elevated',-3,48,74,0,-6,12,61],
    ['head',-24.,1.7,-23.,0,2.,-4.,54],
    ['beak',9,2.3,-34.,0,1.,-8.,67],
    ['crown',13,17,-11,0,6,1,61],
    ['altar',-4.991,10,-5.11,0,6,0,56],
    ['back',-8,8,29,0,-2,12,62],
    ['spine',-4.5,10,33,0,-6,28,57],
    ['bow',5,-3,59,0,-12,43,53],
    ['haunch',-37,-14,25,-10,-12,16,63],
    ['saddle',-28,-6,4,-6,-11,21,61],
    ['ribs',32,-21,32,2,-16,19,62],
    ['look',-55,2.,-39.,0,0,1,51],
    ['hoof',-24,-30.,-19.,-10,-31.,-2,66],
    ['snare',22,15,26,0,8,4,57],
    ['ferry',-42,4,-55,0,8,-10,49,1],
    ['ship',52,15,-6,0,5,6,57,1],
    ['starboard',-52,17,7,0,5,4,59,1],
    ['fluke',26,15,60,0,5,35,62,1],
    ['snout',23,5,-32,3,6,-19,61,1],
    ['port',-19,6,-32,-8,4,-18,64,1],
    ['cheek',-20.5,4.65,-19.4,-9,3.06,-16.7,58,1],
    ['gill',21,5.156,-2.,8.,2.51,-9.,58,1],
    ['beam',24.,5.528,1.,9.,2.347,3.,58,1],
    ['strut',-14.,6.516,10.,-9.,1.66,6.11,64,1],
    ['snorkel',-15.36,4.,-14.7,-9.684,2.752,-16.78,61,1],
    ['prows',.213,3.87,-39.16,0,3.96,-23.,67,1],
    ['whale',-6.7,15.,-37.16,.1,7.,-22.,59,1],
    ['fin',-17.34,16.71,44.21,-7.168,6.12,33.827,59,1],
    ['tail',22.,11,32.,0,4.,28.,59,1],
    ['spout',-4.73,21.,1.331,3.251,13.,-5.31,61,1],
    ['deck',-4,18,-12,1,13,0,56,1],
    ['steps',-8,16,21,0,11,8,67,1],
    ['cockpit',-16,14,-6,-1,10,-3,57,1],
    ['bridge',15,14,-21,0,9,0,63,1],
    ['lobby',-9,10.63,-1.,0,10.19,-1.1,63,1],
    ['lounge',7.137,10.342,-2.171,2.391,10,-1,69,1],
    ['seats',-3.744,10.471,3.812,2.,9.819,-3.587,73,1],
    ['pilot',.68,10.57,-3.571,0,9.687,-6.861,57,1],
    ['ticket',1.521,10.623,2.33,0,9.993,6.,71,1],
    ['bowdoor',.11,10.23,-12.264,0,10.,-6.47,61,1],
    ['passage',-6.164,10.336,8.67,-5.646,10.121,-5.,61,1],
    ['boarding',5.571,10.169,14.,1,10,2,61,1],
    ['sternboat',-21,8,27,0,5,11,59,1],
    ['waterline',31,.13+1.45,-13,0,4.,-14,55,1],
    ['island',-31,59,48,0,7,1,54,1]
  ]){
    const tag=shot[0]
    if(wanted.length&&!wanted.includes(tag))continue
    await p.evaluate(([label,x,y,z,u,t,w,f,boat])=>{
      const {camera:c,u:uniforms}=qa.e
      const pos=boat?qa.env.ferry:qa.env.tender,angle=boat?-1.854:1.84
      const point=(x,y,z)=>pos.clone().set(x,y,z).applyAxisAngle(pos.clone().set(0,1,0),angle).add(pos)
      c.position.copy(point(x,y,z));c.lookAt(point(u,t,w))
      c.fov=f;c.updateProjectionMatrix();c.updateMatrixWorld()
      qa.state.p.copy(c.position);uniforms.uPlayer.value.copy(c.position)
      qa.meadow.update(c.position,true)
      uniforms.uFocus.value.copy(c.position).addScalar(.14)
    },shot)
    await p.waitForTimeout(237)
    await snap(filename+'-'+tag)
  }
}
