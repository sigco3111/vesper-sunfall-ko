const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
 const info=await p.evaluate(()=>{
  const {beast,game,state:s}=qa
  qa.hold=true;qa.hud.visibility(true)
  s.intro=0
  s.q.identity()
  qa.chase.manual=999
  qa.step(.721)
  return {joints:beast.rig.bones.length,parts:beast.rig.parts,faces:beast.rig.mesh.geometry.index.count/3}
 })
 console.log('rig',info)
 for(const [name,action,t,yaw,pitch,zoom] of [
  ['rear',null,.06,0,.23,.96],
  ['shoulder',null,.13,-.817,.22,.83],
  ['claws','form1',.775,-1.09,.245,.784],
  ['slide','form2',.237,-1.064,.28,.94],
  ['open',null,.206,-.553,.39,1.11],
  ['span',null,.28,-.04,.37,1.15],
  ['aerial',null,.373,-.03,.187,1.06],
  ['fold','form3',.351,.347,.312,1.122],
  ['lock',null,.679,.978,.142,.93],
  ['strike','strike',.209,2.17,.21,.954],
  ['guard',null,.616,2.82,.073,.874],
  ['stand','form0',.731,1.88,.17,.692]
 ]){
  const stats=await p.evaluate(([a,t,yaw,pitch,zoom])=>{
    let {state:s,chase:c,e,beast}=qa
    Object.assign(c,{manual:999,zoom,yaw,pitch})
    if(a)qa.dispatch(a)
    qa.step(t)
    let r=beast.rig
    return [r.parts,r.bones.length,r.mesh.geometry.index.count/3,r.mesh.visible,s.transition.toFixed(2)]
  },[action,t,yaw,pitch,zoom])
  assert.deepEqual(stats.slice(0,4),[info.parts,info.joints,info.faces,true])
  await p.waitForTimeout(114)
  await snap(filename+'-'+name)
 }
}
