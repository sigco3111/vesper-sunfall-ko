// Camera blocking, in metres relative to the mount, a moving joint or an enemy.
// Injected by the film tools only. No camera cuts or time remapping in play.
module.exports=async function director({sequence,quality=3,record=false}){
 const {e,audio,beast,film,frames}=qa
 let render
 await new Promise(resolve=>{window.requestAnimationFrame=callback=>{render=callback;resolve()}})
 const start=performance.now()
 audio.muted=true
 e.setQuality(quality)
 render(start)
 qa.hold=false
 const present=frames.present.bind(frames)
 frames.present=(time,_,dt)=>{
   const frame=present(time,film.alpha,dt)
   const {s,game,world}=frame,{p}=s,c=e.camera
   const {name,u}=film
   const v=(x,y,z)=>p.clone().set(x,y,z)
   const at=(...a)=>v(...a).add(p)
   const shot=(eye,aim,fov=48,roll=0,lens=0,rush=.01)=>{
     c.position.copy(eye);c.up.set(0,1,0)
     c.lookAt(aim);c.rotateZ(roll)
     c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld()
     e.u.uFocus.value.copy(aim)
     e.u.uLens.value.set(eye.distanceTo(aim),lens)
     e.u.uRush.value=rush
   }
   const rig=(b,...a)=>v(...a).applyMatrix4(world?.[b.idInRig]||b.matrixWorld)
   switch(name){
     case 'gaze':{
       const skull=beast.head.skull
       shot(rig(skull,.996+.718*u,.173+.302*u,-1.011-1.066*u),rig(skull,.36-.248*u,.065,-.657+.275*u),40+3*u,.034-.073*u,.008-.004*u)
       break
     }
     case 'pilot':{
       const body=beast.rider.body
       shot(rig(body,1.18+.758*u,.813-.159*u,-1.196+.63*u),rig(body,.012,.563,-.078),38,-.057+.04*u,.006)
       break
     }
     case 'dawn':shot(at(-2.81+3.55*u,3.276+.504*u,6.6+1.772*u),at(0,2.21,-.23),53+.98*u);break
     case 'drive':shot(at(5.53+.47*u,.828+.343*u,-4.43+4.1*u),at(0,1.592,-.747),45,.011+.049*u,.002,.16);break
     case 'road':shot(at(-.979+.83*u,3.694-u*.729,7.983-.97*u),at(0,.634+.707*u,-4),56,-.057+.055*u,0,.221);break
     case 'ravine':shot(at(8.8-1.431*u,1.411+1.14*u,5.41-3.37*u),at(0,1.66,-1.078),42,.042-.073*u,0,.13);break
     case 'claw':shot(at(-2.09-2.642*u,1.321+1.83*u,4.14+1.751*u),at(0,1.44,.036),49,-.053+.055*u,.0016,.158);break
     case 'approach':shot(at(.985-u*3.04,2.963-1.352*u,7.343-.227*u),at(0,2.288+.65*u*u,-1.57),58,.024-.066*u,0,.12);break
     case 'spire':shot(at(-7.764-1.221*u,1.596+.624*u,4.447+1.32*u),at(-.63,1.225,1.47),55,-.09+.122*u,.001,.12);break
     case 'crown':shot(at(-2.43+.664*u,7.776-.461*u,6.12+1.47*u),at(.691,1.167,-.56),51,.041-.073*u);break
     case 'iris':{
       const f=game.enemies[0],a=-f.yaw
       const local=(x,y,z)=>v(x*Math.cos(a)+z*Math.sin(a),y,z*Math.cos(a)-x*Math.sin(a)).multiplyScalar(f.size).add(f.p)
       shot(local(.879-.7*u,.34,-2.89+.438*u),local(0,.012,-.653),39,.04,.006)
       break
     }
     case 'attack':shot(at(5.894-3.07*u,2.221+1.25*u,-4.799-1.94*u),at(-.72,1.97,-.562),46,-.082+.133*u,.0014);break
     case 'slash':shot(at(.41-2.08*u,4.749-.97*u,6.965),at(-1.12,1.823,-1.644),49,.066-.109*u);break
     case 'dial':shot(at(7.04-3.71*u,2.21+4.93*u,7.91+3.18*u),at(1.181,3.232+1.8*u,-2.33),49,.008);break
     case 'unfold':shot(at(4.4-1.357*u,3.337+1.291*u,5.781+5.031*u),at(0,1.877,.3),53,.034-.056*u,.00086,.144);break
     case 'fall':shot(at(4.321-3.72*u,9.577-5.021*u,8.619-1.277*u),at(-.378,.994,-3),61,-.141+.195*u,0,.253);break
     case 'tide':shot(at(3.048-2.141*u,1.091+.462*u,-8.178+1.055*u),at(0,1.832,0),55,.055-.058*u,.001,.282);break
     case 'river':shot(at(-1.711+2.83*u,1.246+u*.766,9.167),at(0,2.271,-1.112),56,.034-.094*u,0,.229);break
     case 'pass':shot(at(-1.275+5.425*u,5.757+2.12*u,8.7-.27*u),at(-1.018,.64,.77),53,-.073+.132*u,0,.175);break
     case 'drop':shot(at(3.384+3.5*u,11.314-6.118*u,-3.131-.49*u),at(-.76,1.199,.14),55,-.03-.09*u,0,.2);break
     case 'ring':shot(at(3.77+2.11*u,3.947-1.672*u,7.274-2.211*u),at(-1.871,1.646,-.417),50,.07-.112*u,.001);break
     case 'altar':shot(at(-3.961+2.941*u,1.235+1.183*u,7.991+1.12*u),at(-2.21,3.071,-1.393),54,-.032+.052*u);break
     case 'city':shot(at(-8.663+.332*u,9.211-3.48*u,.417+3.5*u),at(1.64,-1.212,-1.2),56,-.116+.196*u,0,.221);break
     case 'dive':shot(at(4.156-2.75*u,3.158-.7*u,6.374+1.24*u),at(0,1.151,-.421),48,-.125+.18*u,0,.152);break
     case 'surge':shot(at(-5.125+3.25*u,7.43-4.583*u,6.771),at(-.54,1.65,-2.01),52,.051-.147*u);break
     case 'final':shot(at(6.187+2.17*u,3.339+2.64*u,5.481-.879*u),at(.99,2.053,-2.161),52,.058-.104*u);break
     case 'sun':shot(at(-6.761+4.339*u,4.482-.61*u,9.418+.433*u),at(.747,2.432,-4),55,.064-.056*u);break
     case 'roll':shot(at(-1.044+.59*u,2.241+.63*u,10.881+1.813*u),at(.686,1.805,-2.066),54,-.124*Math.sin(u*6.283),0,.21);break
     case 'vault':shot(at(.897-2.019*u,3.517+.417*u,6.484+.88*u),at(.267,2.214,-1.143),66,.058-.104*u,0,.281);break
     case 'night':shot(at(2.61+2.657*u,1.375+1.122*u,-11.842-9.418*u),at(0,4.92+2.91*u,.51),54,0);break
   }
   return frame
 }
 film.draw=(i,warm=4)=>{
   const beat=i/40,row=sequence.find(([name,a,b])=>beat>=a&&beat<b)
   if(!row)throw Error('Out of sequence at frame '+i)
   const [name,a,b,from,to]=row,u=(beat-a)/(b-a),tick=from+(to-from)*u
   const target=Math.floor(tick)+1
   const cut=name!==film.name,skip=target-film.t>5
   if(target<film.t)throw Error('The shot list must run forward in time')
   film.name=name;film.u=u;film.alpha=tick-Math.floor(tick)
   audio.muted=!record||skip
   film.advance(target)
   audio.muted=!record
   if(cut||skip)e.history.reset()
   render(start)
   if(cut||skip)for(let j=0;j<warm;j++)e.render()
   return e.r.domElement
 }
}
