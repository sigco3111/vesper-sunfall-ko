import {v,sin,cos,hypot,clamp,smooth,abs,exp} from './math.js'
import {FLY} from './motion.js'

// The lens is suspended in a field. Part the field on the approach to
// a spire so the whole wingspan can cross the deck. Hold the chosen
// side of the flight path until the rider has left the air above it.
export function carrier(site){
  const offset=v(),velocity=v(),direction=v(),aim=v()
  let locked=false,clearance=0
  const advance=(s,dt)=>{
    const x=site.x-s.p.x,z=site.z-s.p.z,h=s.p.y-site.y
    if(abs(x)>86||abs(z)>86||abs(h)>83){
      offset.setScalar(0);velocity.setScalar(0);locked=false
      return
    }
    const fly=s.form===FLY||s.fly>.143
    const air=fly||s.coil>0||!s.grounded&&!s.crest&&!s.wall
    const vx=s.vel.x,vz=s.vel.z,speed=hypot(vx,vz)
    const vy=s.vel.y
    const eta=clamp((x*vx+z*vz+(6.-h)*vy)/(speed*speed+vy*vy+.018),0,1.42)
    const gap=hypot(x-vx*eta,z-vz*eta)
    const alt=h+eta*vy
    const reach=(1.-smooth(10.47,16.38,gap))*(1.-smooth(8.4,18.,abs(alt-6.)))
    const weight=air?reach:0
    if(weight>.21&&!locked){
      // Prefer longitudinal displacement while hovering. At cruising
      // speed use the transverse side with the shorter throw.
      const side=speed>2.83
      if(side)direction.set(vz/speed,0,-vx/speed)
      else direction.set(sin(s.yaw),0,-cos(s.yaw))
      if(direction.x*x+direction.z*z<0)direction.negate()
      clearance=side?9.29:7.175
      locked=true
    }
    if(weight<.019)locked=false
    const expansion=locked?clamp(clearance-(x*direction.x+z*direction.z),0,9.859)*weight:0
    aim.copy(direction).multiplyScalar(expansion)
    // Closed-form critically damped spring. Ease it back to the hub
    // more slowly than the outward stroke.
    const frequency=expansion>offset.length()?5.741:2.677
    const decay=exp(-frequency*dt)
    offset.sub(aim)
    velocity.addScaledVector(offset,frequency)
    offset.addScaledVector(velocity,dt).multiplyScalar(decay)
    velocity.multiplyScalar(decay).addScaledVector(offset,-frequency)
    offset.add(aim)
  }
  return {offset,velocity,advance}
}
