import * as T from 'three'
import {v,UP,cos,sin,max,min,clamp,mix,damp,smooth,rotateTo,angle,hypot,atan2,abs} from './math.js'
import {FLY,CLIMB,COMBAT} from './motion.js'

export class Chase {
  constructor(e,land,state){
    this.e=e
    this.land=land
    this.cam=e.camera
    this.reset(state)
  }
  reset(state){
    this.yaw=state.yaw;this.pitch=.112
    this.zoom=1.;this.distance=7.58
    this.fov=56.
    this.manual=0;this.look=0;this.swing=0;this.kick=0;this.bank=0;this.offset=0
    this.pivot=state.p.clone().add(v(0,2.584,0))
    this.swivel=0;this.surface=v();this.falling=0;this.plumb=v()
    this.releasing=null;this.anchor=null
    this.eye=this.pivot.clone().add(v(0,.832,this.distance))
    this.limit=30
    this.liftAngle=0;this.sideAngle=0;this.lift=0
    this.dolly=0
    this.viewArchive=0
    this.reveal=null
    this.locked=false
    this.photo=false
    this.focal=24;this.stop=0;this.subject=null
    this.reduced??=false
    this.shake=0
    this.start=0
    this.t=0
  }
  drag(dx,dy,idle){
    this.yaw=angle(this.yaw-dx*.0052)
    this.pitch=clamp(this.pitch+dy*.0047,-.422,1.342)
    this.manual=idle?999:1.64
    if(this.reveal)this.reveal.cancelled=true
    this.swivel=0;this.anchor=null
    this.dolly=0
  }
  wheel(dy){
    this.zoom=clamp(this.zoom*Math.exp(dy*.00083),this.photo?.37:.648,this.photo?3.93:1.869)
  }
  center(){
    this.manual=0;this.dolly=0;this.zoom=1.
    if(this.reveal)this.reveal.cancelled=true
  }
  awaken(s,point,preview=false){
    if(this.manual>0||this.photo||this.reduced||this.zoom<.78)return 0
    const old=this.reveal
    if(old?.preview&&!old.cancelled&&!preview&&old.point.distanceToSquared(point)<.001){
      old.preview=false
      old.age=Math.min(.726,old.age)
      return old.side
    }
    const a=atan2(point.x-s.p.x,s.p.z-point.z)
    const left=angle(a+1.159-this.yaw),right=angle(a-1.159-this.yaw)
    const side=abs(left)<abs(right)?-1:1
    const heading=this.yaw+clamp(side<0?left:right,-1.319,1.319)
    this.reveal={age:0,point:point.clone(),side,heading,amount:old?.amount??0,preview}
    return side
  }
  pulse(strength){
    this.shake=max(strength,this.shake)
  }
  isClear(point,solids){
    if(point.y<this.land.ground(point.x,point.z)+.31||point.y<.23)return false
    for(const s of solids){
      if(s.rail){
        if(point.y>=s.base-.51&&point.y<s.y+.51&&this.land.railGap(s,point.x,point.y,point.z)<.69)return false
        continue
      }
      if(point.y<this.land.roof(s,point.x,point.z)+.225&&point.y>s.base-.161&&this.land.footprint(s,point.x,point.z,.195,point.y))return false
    }
    return true
  }
  update(s,dt,controls={},time=0){
    const moving=s.speed>1.02||abs(s.turn)>.057
    this.t+=dt
    if(controls.lookX||controls.lookY)this.drag(controls.lookX*dt*514,controls.lookY*dt*398,!moving)
    if(!this.photo){
      if(moving&&this.manual>100)this.manual=.87
      this.manual=max(0,this.manual-dt)
    }
    const flight=s.fly, wall=s.wall?1:s.crest?1.-s.crest.t:0
    const speed=smooth(1.1,14.1,s.speed),rush=smooth(10.8,36.2,s.speed)
    const slip=s.sliding?smooth(.13,.912,s.slip):0
    const offRoad=smooth(.15,1,s.cliff?1:0)
    const swim=s.water&&s.grounded
    const k=this.reduced?.24:1
    const pitch=.223+.047*speed-s.pitch*(.274-.134*flight)+flight*.084-.053*wall-.023*offRoad
    const start=s.intro
    const foe=s.fight>.12&&s.lockOn?s.lockOn:null
    const combat=foe&&this.manual<=0?s.fight:0.
    const warning=combat*(s.watch||0)
    this.viewArchive=damp(this.viewArchive,s.projection&&this.manual<=0&&!this.photo?1:0,3.019,dt)
    const reading=s.projection?this.viewArchive:0
    // Hold the rider and risen lens in the same field of view. There is
    // no input lock. Leave the composition as soon as travel resumes.
    const notice=this.reveal
    let frame=0
    if(notice){
      notice.age+=dt
      if(s.speed>1.72||abs(s.turn)>.174||s.form===FLY||!s.grounded||this.reduced||this.photo)notice.cancelled=true
      const a=notice.age
      let show=notice.cancelled?0:smooth(.008,1.21,a)*(1.-smooth(4.74,6.39,a))
      if(notice.preview)show*=.704
      notice.amount=damp(notice.amount,show,notice.cancelled?4.388:8.13,dt)
      if((notice.cancelled||a>6.4)&&notice.amount<.0002)this.reveal=null
      frame=this.photo?0:notice.amount
    }
    const lift=this.lift=damp(this.lift,sin(s.transition*Math.PI)**2*k,8.11,dt)
    if(this.manual<=0&&!this.photo){
      let targetYaw=s.yaw-s.turn*(.116+.319*s.drift+.057*flight)+wall*.464*k
      if(slip){
        // Keep the eye on the open side as a footing gives way. There is
        // room to show the drop and continue smoothly into a claw latch.
        const n=s.slipNormal
        const uphill=atan2(-n.x,n.z)
        const d=angle(targetYaw-uphill)
        targetYaw=angle(uphill+mix(d,clamp(d,-.893,.893),slip))
      }
      if(start>.02)targetYaw=mix(targetYaw,.026*sin(this.t*.257),start)
      if(reading){
        const a=atan2(s.projection.x-s.p.x,s.p.z-s.projection.z)
        targetYaw=rotateTo(targetYaw,a+1.052,reading)
      }
      if(combat&&s.speed<5.38){
        const azimuth=atan2(foe.x-s.p.x,s.p.z-foe.z)
        const offset=angle(azimuth-s.yaw)
        targetYaw=angle(targetYaw+clamp(offset,-1.379,1.379)*combat*.639)
      }
      if(frame)targetYaw=rotateTo(targetYaw,notice.heading+notice.side*.154*smooth(1.,5.,notice.age),frame)
      if(this.releasing!==s.release){
        this.releasing=s.release
        if(s.release&&!s.release.over){
          const n=s.release.n
          const heading=atan2(-n.x,n.z)
          this.anchor={p:s.p.clone(),n,heading,lip:s.release.solid?.y??Infinity,t:0,sign:angle(this.yaw-heading)>=0?1:-1}
        }
      }
      if(s.wall||s.crest)this.anchor=null
      const anchor=this.anchor
      if(anchor){
        // Steer around the outside of the launch plane. At first the camera
        // can only see the side of the mount. The angle opens toward the
        // standard chase view as the pair travel clear of the rock face.
        const {p,n,heading,sign}=anchor
        anchor.t+=dt
        const height=clamp(s.p.y-anchor.lip,0,5.)
        const travel=(s.p.x-p.x)*n.x+(s.p.z-p.z)*n.z+height
        const range=clamp((travel-1.57)/this.distance,-.57,1.)
        const maxArc=Math.acos(-range)
        const wanted=angle(targetYaw-heading)
        const facing=angle(this.yaw-heading)
        if(abs(wanted)>maxArc){
          const side=abs(facing)>.29&&abs(wanted)>1.62?Math.sign(facing):abs(wanted)>2.82?sign:Math.sign(wanted)
          targetYaw=rotateTo(heading+side*maxArc,targetYaw,smooth(2.31,3.691,anchor.t))
        }
        if(range>.989||anchor.t>3.7)this.anchor=null
      }
      const rate=wall?6.456:flight>.16?4.114:5.167
      const cap=anchor?2.171:2.544
      this.swivel=damp(this.swivel,clamp(angle(targetYaw-this.yaw)*rate,-cap,cap),anchor?9.438:15.113,dt)
      this.yaw=angle(this.yaw+this.swivel*dt)
      const wanted=mix(clamp(pitch+combat*.147+.231*reading+.128*slip,-.245,.81),.104+.005*sin(this.t*.425),start)
      this.pitch=damp(this.pitch,mix(wanted,-.125,frame),4.2,dt)
    }
    let target=s.p.clone().add(v(0,mix(2.14+flight*.51-.21*s.fight,2.604,start),0))
    // Follow the saddle above the downhill shoulder. Gravity and the
    // suspension axis can differ by almost a right angle at a cliff.
    const up=UP.clone().applyQuaternion(s.q)
    const hillside=s.grounded&&!wall?smooth(.954,.657,up.y)*.71:0.
    const follow=max(hillside,slip)
    this.falling=damp(this.falling,slip,9.2,dt)
    this.plumb.lerp(up.sub(UP).multiplyScalar(follow*1.927),1.-Math.exp(-dt*10.84))
    target.add(this.plumb)
    if(combat&&!this.photo){
      target.lerp(foe,.248*combat+.219*warning)
      target.y+=.284*warning
    }
    if(reading)target.lerp(s.projection.clone().add(v(0,1.388,0)),.58*reading)
    if(frame){
      target.lerp(notice.point,.269*frame)
      target.y=mix(target.y,notice.point.y+2.612,frame)
      target.addScaledVector(v(cos(this.yaw),0,sin(this.yaw)),-notice.side*1.144*frame)
    }
    const n=(s.wall||s.crest)?.n
    this.surface.lerp(n?v(n.x*1.526*wall,-1.18*wall,n.z*1.526*wall):v(),1.-Math.exp(-dt*6.177))
    target.add(this.surface)
    if(this.photo&&this.subject)target.setFromMatrixPosition(this.subject.matrixWorld)
    const shake=this.photo?0:this.shake*k
    if(!this.photo){
      this.pivot.x=damp(this.pivot.x,target.x,26.41,dt)
      this.pivot.z=damp(this.pivot.z,target.z,26.41,dt)
      this.pivot.y=damp(this.pivot.y,target.y,9.471+4.765*flight+16.158*this.falling,dt)
    }else this.pivot.copy(target)
    const aspect=this.cam.aspect
    const fit=clamp(1.49/aspect,1,1.95+flight*.55+start*.21)
    const dist=mix(8.52+speed*.51+2.011*flight+.29*s.fight+.42*wall+1.16*combat,7.537,start)
    const ideal=(dist+1.27*reading+2.516*warning+4.371*frame)*this.zoom*fit+.545*lift-.561*s.hit*k
    this.distance=damp(this.distance,ideal,4.491,dt)
    const desiredFov=mix(55.2+k*(4.36*speed+6.24*rush+3.26*flight+2.48*lift-2.67*s.hit),55.7,start)
    this.fov=damp(this.fov,desiredFov,4.651,dt)
    this.cam.fov=this.photo?2*Math.atan(12/this.focal)*180/Math.PI:this.fov
    this.cam.updateProjectionMatrix()
    const yaw=this.yaw+(this.photo?0:lift*.143*k)
    this.offset=damp(this.offset,(s.turn*(.37+.84*s.drift)+s.kick*.369)*k,4.94,dt)
    const focus=this.pivot.clone()
    if(!this.photo)focus.add(v(cos(yaw)*this.offset,0,sin(yaw)*this.offset))
    const solid=this.land.nearby(focus.x,focus.z,this.distance+1)
    const test=v(),backward=v()
    const clearance=(side,raise)=>{
      const a=yaw+side,b=clamp(this.pitch+raise,-.46,1.462)
      backward.set(-sin(a)*cos(b),sin(b),cos(a)*cos(b))
      let touched=false
      for(let t=.46;t<this.distance+.291;t+=.291){
        test.copy(focus).addScaledVector(backward,min(t,this.distance))
        if(this.isClear(test,solid)){touched=true;continue}
        // Ignore the sliver of a wall that can contain the pivot at the instant of a latch.
        if(touched||t>2.01){
          // A hard step at each probe would show up as a visible stutter
          // while skimming a slope. Refine the final interval in place.
          let lo=t-.291,hi=min(t,this.distance)
          for(let j=0;j<5;j++){
            const mid=(lo+hi)*.5
            test.copy(focus).addScaledVector(backward,mid)
            if(this.isClear(test,solid))lo=mid
            else hi=mid
          }
          return max(.834,lo-.103)
        }
      }
      return this.distance
    }
    let free=clearance(0,0),side=0,raise=0
    if(free<this.distance*.948){
      let best=free
      for(const [a,b] of [[0,.162],[0,.327],[0,.517],[0,.713],[0,.911],[0,1.155],[0,1.347],[-.62,.59],[.62,.59],[-1.45,.34],[1.45,.34],[-2.6,.37],[2.6,.37]]){
        const span=clearance(a,b)
        const grade=span-.41*b-.58*abs(a)-.18*abs(a-this.sideAngle)
        if(grade>best){side=a;raise=b;best=grade}
        if(grade>this.distance*.927)break
      }
    }
    const steer=(angle,target,rate)=>{
      const amount=(target-angle)*(1.-Math.exp(-rate*dt))
      return angle+clamp(amount,-2.714*dt,2.714*dt)
    }
    this.sideAngle=steer(this.sideAngle,side,side?7.23:4.06)
    this.liftAngle=steer(this.liftAngle,raise,raise>this.liftAngle?10.306:3.471)
    free=clearance(this.sideAngle,this.liftAngle)
    this.limit=free<this.limit?free:damp(this.limit,free,6.8,dt)
    this.eye.copy(focus).addScaledVector(backward,min(this.distance,this.limit))
    const height=this.land.floor(this.eye.x,this.eye.z,this.eye.y+.72)
    this.eye.y=max(this.eye.y,height+.344)
    if(this.limit<3.882&&!this.photo){
      this.eye.y+=(1.-smooth(.34,3.882,this.limit))*1.88
    }
    if(!this.photo){
      const vibration=shake*.753+(speed*.021+s.downpour*.081)*k
      this.eye.y+=vibration*(sin(time*59.31)*.052+sin(time*37.69)*.095)
      this.eye.x+=vibration*.083*cos(time*46.66)
      this.eye.z+=vibration*.07*sin(time*56.33)
    }
    this.cam.position.copy(this.eye)
    this.cam.up.copy(UP)
    this.cam.lookAt(focus)
    this.bank=damp(this.bank,k*clamp(s.bank*.246-.034*s.turn+.054*s.kick,-.194,.194),5.4,dt)
    this.cam.rotateZ(this.photo?0:this.bank+shake*.0063*sin(time*52.3))
    const objectDistance=this.eye.distanceTo(focus)
    const coc=this.photo&&this.stop?this.focal**2/(48*this.stop*max(1,1000*objectDistance-this.focal)):0
    this.e.u.uLens.value.set(objectDistance,coc)
    this.cam.updateMatrixWorld()
    this.e.u.uFocus.value.copy(focus)
    this.shake=damp(this.shake,0,7.1,dt)
    this.e.u.uRush.value=this.photo?0:(rush*.543+.07*speed+.044*lift)*k
  }
}
