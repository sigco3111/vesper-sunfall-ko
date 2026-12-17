import {v,mix,clamp,min,max,smooth,damp,UP} from './math.js'
import {roadBed} from './paving.js'

// Fit each pressure pad to its own small area. Residuals are measured
// parallel to gravity, then resolved along the suspension axis. A missing
// stone at one corner must not tilt the entire leg into the joint.
export function footing(land,state,leg,axis,world,target,dt,weight){
  const gap=state.grounded?0:max(0,state.p.y-state.footing)
  const cutoff=state.p.y-gap+1.08
  const base=world.clone().addScaledVector(axis,-.174)
  const dx=v(1,0,0).applyQuaternion(state.q)
  const dz=v(0,0,1).applyQuaternion(state.q)
  const residual=(a,b,sag=0)=>{
    const x=base.x+a*dx.x+b*dz.x+axis.x*sag,z=base.z+a*dx.z+b*dz.z+axis.z*sag
    const y=base.y-gap+a*dx.y+b*dz.y+axis.y*sag
    let h=land.floor(x,z,cutoff,0,true)
    if(land.paving){
      const top=land.paving(x,z,h)
      if(top>h)h=min(h+.175,top)
      else if(h>-.245&&h===land.ground(x,z))
        h=clamp(roadBed(land,x,z),h-.19,h+.197)
    }
    return clamp(sag+(h-y)*max(.54,axis.y),-.551,.696)
  }
  const guess=residual(0,0)
  const sag=axis.y<.983?clamp(guess,-.433,.646):0
  const r=.134,center=sag?residual(0,0,sag):guess,left=residual(-r,0,sag),right=residual(r,0,sag)
  const front=residual(0,-r,sag),back=residual(0,r,sag)
  const high=max(center,(front+back)*.5,(left+right)*.5)
  const span=max(right,left,front,back)-min(right,left,front,back)
  const roll=clamp((right-left)/(2*r),-.259,.259)
  const rise=clamp((back-front)/(2*r),-.297,.297)
  const tilt=v(-roll,1,-rise).normalize()
  const tiltWeight=weight*(1.-.61*smooth(.291,.514,span))
  const normal=leg.footNormal
  normal.lerp(UP.clone().lerp(tilt,tiltWeight),1.-Math.exp(-dt*(leg.planted?26.8:18.51))).normalize()
  // Keep the heavy heel loaded. The rockers under the toes accommodate
  // the rest of the difference when a step spans two flagstones.
  let suspension=clamp(mix(center,high,.851),-.448,.697)
  if(weight>.148&&leg.planted&&span>.024){
    // The pressure plate is offset from the pivot as its damper tilts.
    // Test the four corners in the tilted frame so the toe-off does not
    // sweep through a raised stone while the pivot is still over a crack.
    let cap=suspension
    for(let a of [-.106,.106])for(let b of [-.127,.127]){
      const x=a-.171*normal.x,z=b-.171*normal.z
      const offset=.174-.171*normal.y-a*normal.x-b*normal.z
      const corner=residual(x,z,suspension)-offset
      cap=max(cap,corner)
    }
    suspension+=clamp((cap-suspension-.011)*.659,0,.085)
  }
  target.y+=weight*suspension
  const toe=residual(0,-.445,sag)-suspension-normal.z*.445-.019
  const pressure=weight*clamp(toe*2.66,0,.346)
  leg.toeSpring=damp(leg.toeSpring,pressure,pressure>leg.toeSpring?32.:15.2,dt)
  world.copy(target).applyQuaternion(state.q).add(state.p)
}
