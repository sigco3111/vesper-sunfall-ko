module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>{
   qa.hold=true;qa.hud.visibility(true)
   qa.dispatch('form2')
   qa.step(2.31,{up:true})
 })
 await snap(filename)
 for(const [id,x,y,z,az,pitch] of [
    ['east',43,99,-61,1.307,.21],['plain',246,103,-64,1.416,.31],
    ['north',38,86,-404,-.433,.099],['south',43,98,68,3.246,.23],
    ['wood',102,44,14,1.147,.37],['west',-265,127,-127,-1.63,.21],
    ['high',30,181,-76,-.33,.327],['vault',-26,79,-386,.13,.055]]){
    await p.evaluate(([x,y,z,az,pitch])=>{
      qa.state.p.set(x,y,z);qa.state.vel.set(0,0,0)
      qa.state.yaw=az;qa.state.q.setFromAxisAngle({x:0,y:1,z:0},-az)
      qa.chase.reset(qa.state)
      qa.chase.drag(0,0,true)
      qa.chase.pitch=pitch
      qa.step(.84)
    },[x,y,z,az,pitch])
    await p.waitForTimeout(216)
    await snap(filename+'-'+id)
 }
}
