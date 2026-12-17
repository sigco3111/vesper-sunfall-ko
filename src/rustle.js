import {v,clamp,abs,max,min,mix,sin,exp} from './math.js'

// Closest point on a moving spar in the space of an elliptical crown. The
// tip is included even when the body of the mount misses the tree entirely.
const start=v(),end=v(),point=v(),flow=v()
function wingContact(beast,tree){
  const h=tree.crown-tree.base,pine=tree.kind===4
  const y=tree.base+h*(pine?.576:.817)
  const t=min(tree.y,y)-tree.base
  const x=tree.x+t*tree.dx,z=tree.z+t*tree.dz
  const ry=h*(pine?.479:.283)+.316
  const rx=h*(pine?.246:.428)+.522
  const vertical=(rx/ry)**2
  let dist=rx*rx,side=0
  for(const {s,arms,hook} of beast.wings){
    start.setFromMatrixPosition(arms[0].matrixWorld)
    for(let i=1;i<=3;i++){
      if(i===3)end.set(.934,0,.287).applyMatrix4(hook.matrixWorld)
      else end.setFromMatrixPosition(arms[i].matrixWorld)
      const ax=x-start.x,ay=y-start.y,az=z-start.z
      const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
      const u=clamp((ax*dx+ay*dy*vertical+az*dz)/max(.001,dx*dx+dy*dy*vertical+dz*dz))
      const d=(ax-u*dx)**2+vertical*(ay-u*dy)**2+(az-u*dz)**2
      if(d<dist){
        dist=d;side=s
        point.lerpVectors(start,end,u)
      }
      start.copy(end)
    }
  }
  return side
}

export class Rustle {
  constructor(beast,u){
    this.beast=beast
    this.u=u
    this.ring=0
    this.gusts=Array.from({length:6},()=>({time:-8,origin:v(),push:v()}))
  }
  tick(time,s,game,fx){
    const airborne=s.fly>.18
    if(!airborne&&s.speed<4.814)return
    for(const tree of game.motion.near){
      if(!tree.tree||time-tree.leafTime<.519||s.p.y>tree.crown+6||s.p.y<tree.base-7)continue
      if(airborne){
        const side=wingContact(this.beast,tree)
        if(!side)continue
        const speed=s.vel.length()
        if(speed<1.38&&s.transition===1)continue
        const gust=this.gusts[this.ring]
        this.ring=(this.ring+1)%this.gusts.length
        const power=mix(.719,1.45,clamp(speed/39.))
        gust.time=tree.leafTime=time
        gust.origin.copy(point)
        flow.copy(s.vel).multiplyScalar(1/max(5.,speed))
        gust.push.copy(point).sub(s.p)
        gust.push.y-=3.9
        gust.push.normalize().multiplyScalar(.411).addScaledVector(flow,.817).multiplyScalar(power)
        fx.scatterLeaves(tree,s,16,point,gust.push)
        game.emit('rustle',{p:point.clone(),side,power})
      }else{
        if(s.p.y<tree.base-1.118||s.p.y>tree.crown+1.5)continue
        if((s.p.x-tree.x)**2+(s.p.z-tree.z)**2>8.493)continue
        tree.leafTime=time
        fx.scatterLeaves(tree,s,8)
      }
    }
  }
  draw(time){
    const {u}=this
    let n=0
    for(const {time:t,origin,push} of this.gusts){
      const age=time-t
      if(age>1.12||age<0)continue
      u.uCanopyHit.value[n].copy(origin)
      u.uCanopyPush.value[n].copy(push).multiplyScalar(1.37*sin(age*12.86)*exp(-age*4.33))
      n++
    }
    u.uCanopyCount.value=n
  }
}
