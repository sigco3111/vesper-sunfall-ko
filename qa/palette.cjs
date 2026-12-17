// Samples used to check exposure, contact and distance at matching times of day.
module.exports=async({p,snap,filename})=>{
  const frames=process.env.FRAMES?process.env.FRAMES.split(' '):null
  const wait=async name=>{
    if(frames&&!frames.includes(name))return
    await p.waitForTimeout(274)
    await snap(filename+'-'+name)
  }
  await p.evaluate(([q,msaa])=>{
    qa.hold=true
    qa.e.forceMSAA=msaa
    qa.e.setQuality(q)
    qa.dispatch('return')
    qa.step(.923)
  },[+(process.env.QUALITY||3),!!process.env.MSAA])
  await wait('start')
  await p.evaluate(()=>{
    qa.hud.visibility(true);qa.step(2.66,{drive:1})
  })
  await wait('ride')
  await p.evaluate(()=>{
    qa.dispatch('return');qa.step(.923);qa.hud.visibility(true)
  })
  for(const shot of [
    ['head',2.46,3.6,-3.95,1.16,2.4,.08,36],
    ['alloy',.32,1.43,-2.09,1.47,1.46,.16,32],
    ['side',-3,3.2,5,9.8,3.2,-6.5,49],
    ['green',5.4,4.26,-4.74,12.1,5.6,-6.01,42],
    ['trail',2,42,-26,-2,32,-65,59,true],
    ['depth',-17,14,-127,-51,34,-90,55,true],
    ['city',5,114,-49,-53,63,-279,59,true],
    ['vale',67,196,57,-12,12,-153,60,true],
    ['falls',-19,12,-42,-53,31,-91,57,true],
    ['slip',-45,37,-74,-52,34,-87,64,true],
    ['lock',-57,68.66,-57,-56,64,-95,44,true],
    ['foam',-43,7,-68,-52,1.1,-87,54,true],
    ['cloud',-49,1.74,-73,-54,9.1,-92,75,true],
    ['basin',-20,46,-118,-55,4,-79,69,true],
    ['delta',-17,10,-187,113,21,-157,67,true],
    ['mirror',-28,2.45,-167,-18,6.72,-214,51,true],
    ['river',-22,13,-182,-32,-4,-226,64,true],
    ['shore',-18,5,-145,-4,2,-171,61,true],
    ['vault',26,71,-207,72,100,-324,53,true],
    ['west',-48,62,-265,-112,47,-351,58,true],
    ['dusk',0,47.4,7.5,0,46.,0.,57,true,1],
  ]){
    if(frames&&!frames.includes(shot[0]))continue
    await p.evaluate(([name,x,y,z,tx,ty,tz,angle,far,night])=>{
      const {camera:c,u}=qa.e
      if(night)qa.e.sky=2
      const y0=far?0:qa.p.y
      c.position.set(x,y0+y,z)
      c.lookAt(tx,y0+ty,tz)
      c.fov=angle;c.updateProjectionMatrix();c.updateMatrixWorld()
      if(far){
        qa.state.p.copy(c.position)
        u.uPlayer.value.copy(c.position)
      }
      u.uFocus.value.set(tx,ty+y0,tz)
    },shot)
    await wait(shot[0])
  }
}
