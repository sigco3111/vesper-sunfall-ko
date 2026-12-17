// Detail, animation and resting-contact inspection at the Waystone.
module.exports=async({p,snap,filename})=>{
  const poses=(process.env.FRAMES||'').split(' ').filter(Boolean)
  const {flyStage}=await import('./traverse.mjs')
  await p.evaluate(q=>{
    qa.hold=true
    qa.e.setQuality(q)
    qa.dispatch('return')
    qa.hud.visibility(true)
  },+(process.env.QUALITY||3))
  await p.evaluate(flyStage,'road')
  await p.evaluate(()=>{
    qa.dispatch('form3')
    qa.step(.38)
  })
  const inspect=async (name,view,look,fov,boss=false)=>{
    if(poses.length&&!poses.includes(name))return
    const s=await p.evaluate(([view,look,fov,boss])=>{
      const {game,e,state}=qa
      const f=game.enemies[boss?3:0],c=e.camera
      const local=vec=>{
        const [x,y,z]=vec,a=-f.yaw
        return f.p.clone().set(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)).multiplyScalar(f.size).add(f.p)
      }
      if(f.life<=0){
        const warden=e.scene.children.find(m=>m.name==='Warden')
        const data=warden.material.uniforms.uJoints.value.image.data
        f.axis=f.p.clone().fromArray(data,28)
        return ['wreck',f.axis.toArray().map(x=>+x.toFixed(2))]
      }
      const at=local(look)
      c.position.copy(local(view))
      c.lookAt(at);c.fov=fov
      c.updateProjectionMatrix();c.updateMatrixWorld()
      e.u.uFocus.value.copy(at)
      return [f.state,f.open.toFixed(2),f.p.toArray().map(x=>+x.toFixed(2))]
    },[view,look,fov,boss])
    if(s[0]==='wreck')await p.evaluate(([view,look,fov])=>{
      const {game,e}=qa,c=e.camera
      const f=game.enemies[0]
      const at=f.axis.clone().add(f.p.clone().set(...look))
      c.position.copy(f.axis).add(f.p.clone().set(...view))
      c.lookAt(at);c.fov=fov
      c.updateProjectionMatrix();c.updateMatrixWorld()
      e.u.uFocus.value.copy(at)
    },[view,look,fov])
    console.log(name,...s)
    await p.waitForTimeout(283);await snap(filename+'-'+name)
  }
  await inspect('mask',[.368,.21,-3.923],[0,.11,-.024],47)
  await inspect('sensor',[.679,.361,-2.375],[0,.012,-.653],39)
  await inspect('profile',[2.514,-.042,-1.617],[.036,.014,-.179],51)
  await inspect('exhaust',[-2.764,.371,3.54],[0,.04,.34],44)
  await inspect('idle',[.262,.29,-5.43],[0,.013,.1],42,true)
  await p.evaluate(()=>qa.step(.962))
  await inspect('aspect',[1.486,.391,-3.788],[0,.179,0],48)
  await inspect('petal',[-2.796,1.162,-.861],[-1.166,.477,.412],39)
  if(!poses.length||poses.some(n=>['wreck','metal','debris'].includes(n))){
    await p.evaluate(flyStage,'waystone')
    await p.evaluate(()=>qa.step(3.67))
    await p.waitForTimeout(240)
    await inspect('wreck',[2.172,.188,2.742],[0,-.071,0],43)
    await inspect('metal',[-.735,1.878,-1.694],[0,-.127,0],46)
    await inspect('debris',[1.473,5.07,7.434],[0,0,0],62)
  }
}
