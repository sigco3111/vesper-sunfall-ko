const {setup}=require('./stage.cjs')
const {compose}=require('./dolly.cjs')
const stock=require('./stock.cjs')
function guide(){
 return compose(require('../../artifacts/'+(process.env.GUIDE||'dawn')+'.json'))
}
async function scene(p,{record=false,q=3}={}){
 await setup(p,q)
 await p.evaluate(stock,+(process.env.LOOK||1))
 await p.evaluate(record=>{
   const {e,frames,shot,game,state:s,audio}=qa
   const present=frames.present.bind(frames)
   const c=e.camera,aim=s.p.clone()
   shot.check={distance:0,degrees:0,errors:[]}
   frames.present=(t,_,dt)=>{
     const [tick,x,y,z,a,b,d,fov,roll,lens]=shot.pose
     const frame=present(t,tick-Math.floor(tick),dt)
     aim.set(a,b,d)
     c.position.set(x,y,z)
     c.up.set(0,1,0)
     c.lookAt(aim);c.rotateZ(roll)
     c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
     e.u.uFocus.value.copy(aim)
     e.u.uLens.value.set(aim.distanceTo(c.position),lens>.00013?lens:0)
     e.u.uRush.value=0
     if(record&&shot.lastEye){
       const {check}=shot
       check.distance=Math.max(check.distance,shot.lastEye.distanceTo(c.position))
       check.degrees=Math.max(check.degrees,shot.lastQ.angleTo(c.quaternion)*57.29578)
       if(!Number.isFinite(check.distance+check.degrees))throw Error('Undefined camera')
     }
     shot.lastEye=c.position.clone();shot.lastQ=c.quaternion.clone()
     return frame
   }
   e.history.reset()
   shot.draw=(pose,look=e.u.uStock.value,warm=0)=>{
     const [tick]=pose
     const end=Math.floor(tick)+1
     e.u.uStock.value=look
     const preview=!record||end-shot.t>5
     if(preview)e.history.reset()
     audio.muted=preview
     shot.advance(end)
     shot.pose=pose
     audio.muted=!record
     shot.present()
     for(let i=0;i<warm;i++)e.render()
     return e.r.domElement
   }
 },record)
}
module.exports={guide,scene}
