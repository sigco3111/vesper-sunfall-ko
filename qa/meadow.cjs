// Density and grounding inspection. Positions are in metres relative
// to each sampled ground patch. Fixed time keeps wind comparable.
module.exports=async({p,filename,snap})=>{
 const want=new Set((process.env.FRAMES||'').split(' ').filter(Boolean))
 const capture=async tag=>{
   if(want.size&&!want.has(tag))return
   await p.waitForTimeout(288)
   await snap(filename+'-'+tag)
 }
 await p.evaluate(q=>{
   qa.hold=true;qa.e.setQuality(q)
   qa.dispatch('return');qa.step(.93)
 },+(process.env.QUALITY||2))
 await capture('start')
 await p.evaluate(()=>{
   qa.hud.visibility(true)
   qa.step(3.12,{drive:1,boost:true})
 })
 await capture('road')
 await p.evaluate(()=>{
   qa.dispatch('return');qa.step(1.14)
   qa.hud.visibility(true)
 })
 for(let view of [
   ['trail',2.27,1.26,-.95,4.43,.55,-5.22,52],
   ['ruts',.439,.762,-8.74,1.52,.326,-13.263,66],
   ['joint',-.547,1.591,-6.647,.271,.012,-5.501,52],
   ['groundwork',1.61,4.287,-19.,2.14,.16,-24.,51],
   ['via',3.44,2.71,-66.481,2.88,.611,-87.731,56],
   ['poppies',3.517,.66,-3.368,4.983,.416,-5.132,47],
   ['bank',-.39,1.837,-5.69,-13,.23,-8.96,49],
   ['white',-2.18,.482,.147,-3.573,.635,-.68,52],
   ['ground',-3.14,.217,-5.,-6.22,.491,-7.315,63],
   ['over',3.25,8.14,-3.158,-.08,.114,-8.06,61],
   ['entry',.23,3.7,-13.,1.,.22,-23.,64],
   ['roots',9.39,1.7,-6.1,12.6,.984,-6.9,56],
   ['hill',20.,18.25,-13.17,-31,.971,-17.05,68],
   ['near',-18.5,9.35,22.61,17,.61,-8.05,62],
   ['crest',76.,12.01,-88.,33.,2.89,-58.11,59],
   ['aerial',25.,68.,47.2,9.,1.,-69.1,64],
 ]){
   if(want.size&&!want.has(view[0]))continue
   await p.evaluate(([label,x,h,z,tx,hy,tz,fov])=>{
     const {camera:c,u}=qa.e
     const y0=qa.land.ground(x,z)
     c.position.set(x,y0+h,z)
     c.lookAt(tx,qa.land.ground(tx,tz)+hy,tz)
     c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
     u.uFocus.value.copy(c.position).addScalar(.07)
     qa.state.p.set(x+5.4,y0,z+7)
     u.uPlayer.value.copy(qa.state.p)
     qa.meadow.update(qa.state.p,true)
   },view)
   await capture(view[0])
 }
}
