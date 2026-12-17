import * as T from 'three'
import {v,quat,UP,TAU,PI,HALF,clamp,pulse,mix,damp,rotateTo,angle,sin,cos,abs,min,max,hypot,sq,atan2,exp,smooth} from './math.js'
import {GATE,CENTER,VENTS,FALLS} from './land.js'

export const RUN=0,CLIMB=1,FLY=2,COMBAT=3
export const MODES=['Run','Climb','Fly','Combat']
export const RATE=1/100
export const PACE={run:3.84,sprint:12.36,climb:2.26,ascent:4.76,flight:15.6,boost:33.8}
export const SHIFT=[1.63,1.74,2.32,1.88]
// Constant-travel centre section with smooth acceleration, zero velocity
// and zero acceleration at both mechanical stops. This avoids stacking
// several S-curves into a very fast snap in the middle of the movement.
export function travelEase(t){
  const ramp=.263
  const x=min(t,1.-t),j=x/ramp
  const f=(x<ramp?ramp*j*j*j*(1.-.5*j):x-.5*ramp)/(1.-ramp)
  return t>.5?1.-f:f
}
const forward=a=>v(sin(a),0,-cos(a))
const heading=d=>atan2(d.x,-d.z)
const yawOfNormal=n=>atan2(-n.x,n.z)
const horizontal=a=>hypot(a.x,a.z)
const approach=(a,b,step)=>a+clamp(b-a,-step,step)
const invTilt=quat(-.092,-.173,.074).invert()

// Some roof edges are guarded by a row of projecting ribs. When the
// rider is urging the mount up against one, walk the foreclaws along
// the lip towards the nearest opening before the shoulders come over.
function upperGrip(s,p){
  const dx=p.x-s.x,dz=p.z-s.z
  const x=dx*s.c-dz*s.s,z=dz*s.c+dx*s.s
  if(abs(x)-s.rx>abs(z)-s.rz)return Math.sign(x*z)*max(0,abs(z)-s.opening.side)
  return -Math.sign(x*z)*max(0,abs(x)-s.opening.end)
}

// Signed distance and outward direction for a circular or rectangular tower.
export function face(s,x,z,height=s.y) {
  if(s.profile)return s.profile(x,z)
  let dx=x-s.x,dz=z-s.z
  if(s.tree){
    const t=clamp(height-s.base,0,s.y-s.base)
    dx-=s.dx*t;dz-=s.dz*t
  }
  if(s.circle){
    const d=hypot(dx,dz)
    if(d<.0001)return {d:-s.rx,n:v(0,0,1)}
    return {d:d-s.rx,n:v(dx/d,0,dz/d)}
  }
  const u=dx*s.c-dz*s.s-s.slope*(height-s.pivot),w=dz*s.c+dx*s.s
  const ax=abs(u)-s.rx,az=abs(w)-s.rz
  const corner=ax>0&&az>0
  const a=corner?Math.sign(u)*ax:ax>az?(Math.sign(u)||1):0
  const b=corner?Math.sign(w)*az:ax>az?0:(Math.sign(w)||1)
  const n=v(a*s.c+b*s.s,0,b*s.c-a*s.s).normalize()
  return {d:corner?hypot(ax,az):max(ax,az),n}
}
export function nearSolids(land,p,zone) {
  return land.nearby(p.x,p.z,zone)
}
export function freshState(land,x=0,z=0) {
  return {
    p:v(x,land.floor(x,z),z),q:quat(0,-1.04,0),vel:v(),yaw:0,turn:0,
    speed:0,signedSpeed:0,grounded:true,wall:null,cliff:false,crest:null,airTime:0,
    intro:1,health:100,power:100,boost:0,boostLock:false,landing:0,drift:0,bank:0,pitch:0,
    form:RUN,weights:[1,0,0,0],from:[1,0,0,0],transition:1,duration:1,
    rates:[0,0,0,0],coast:[0,0,0,0],launch:0,coil:0,load:0,strikeOff:0,brake:0,aimTime:0,aimYaw:0,
    release:null,approachTime:0,callReady:true,
    run:1,fly:0,climb:0,fight:0,flash:0,hit:0,kick:0,damage:0,callAge:2,
    jumpWindow:0,coyote:.135,detach:0,roll:0,rollAge:0,rollSign:0,beat:0,beatClock:0,
    sweep:[0,0],sweepVelocity:[0,0],cushion:0,cushionRate:0,spray:0,downpour:0,
    dash:0,evade:0,evadeCooldown:0,dive:0,landingLock:0,water:false,footing:0,
    pending:'',attackTime:0,attackLock:0,chain:0,chainAge:0,pulseLock:0,iFrames:0,
    airborneAttack:false,surfaceType:'stone',nearWall:false,warning:0,stopped:false,
    slip:0,slipNormal:v(0,1,0),sliding:false,
  }
}

export class Motion {
  constructor(land,events=()=>{}) {
    this.land=land
    this.s=freshState(land)
    this.emit=events
    this.near=[]
    this.lastQuery=v(999,999,999)
    this.t=0
  }
  reset(site=null,opening=false){
    const base=site||{x:0,z:0}
    const state=freshState(this.land,base.x,base.z+(site?4.4:0))
    if(!opening){
      state.intro=0
      state.q.identity()
    }
    if(site)state.p.y=site.y
    Object.assign(this.s,state)
    this.lastQuery.set(999,999,999)
  }
  select(next){
    const s=this.s
    if(next<0||next>3||next===s.form)return
    const previous=s.form
    s.intro=min(.997,s.intro)
    s.from=s.weights.slice()
    // Coast the previous gear trains briefly when a shift is interrupted.
    // Scale all four tangents together to stay inside the weight simplex.
    let time=.109
    for(let i=0;i<4;i++)if(s.rates[i]<-.00001)time=min(time,.87*s.from[i]/-s.rates[i])
    for(let i=0;i<4;i++)s.coast[i]=time*s.rates[i]
    s.transition=0
    s.duration=max(SHIFT[next],2.122*s.from[FLY])*(.36+.64*Math.sqrt(max(0,1-s.from[next])))
    s.form=next
    s.flash=.467
    s.launch=0
    s.hit=s.kick=s.attackTime=s.dash=s.aimTime=0
    s.airborneAttack=false
    if(s.wall||s.crest){
      const normal=s.wall?.n||s.crest.n
      s.coil=s.jumpWindow=0
      const pushing=s.crest||s.wall&&s.wall.solid&&s.wall.solid.y-s.p.y<1.71
      this.letGo(!!pushing)
      s.wall=s.crest=null
      s.grounded=false;s.detach=.813;s.airTime=0
      if(pushing){
        s.vel.copy(normal).multiplyScalar(-6.24)
        s.vel.y=7.46
      }else{
        s.vel.copy(normal).multiplyScalar(next===FLY?5.12:4.61)
        s.vel.y=next===COMBAT?8.11:6.2
        s.yaw=heading(normal)
      }
    }
    if(next===FLY){
      s.launch=s.grounded?.851*(1.-smooth(0.,.82,s.fly)):0
      s.jumpWindow=s.coyote=s.coil=0
      if(!s.fly){s.beatClock=0;s.beat=0}
      s.landingLock=s.launch+1.042
    }else{
      if(previous===FLY){
        // Once committed, carry momentum through the recovery if there
        // is headroom for the wing on the far side of the roll.
        const left=1.234*(.93-s.rollAge)
        const gap=s.p.y-s.footing+s.vel.y*left-(next===COMBAT?11.9:7.47)*left*left
        if(s.rollAge<.19||gap<1.58)s.rollSign=0
        s.vel.y=min(s.vel.y,8.)
        s.landingLock=0
      }
      if(next===COMBAT&&s.p.y>this.land.floor(s.p.x,s.p.z,s.p.y+.4)+3.65)s.airborneAttack=true
    }
    this.emit('shift',{next,previous,p:s.p,duration:s.duration})
  }
  letGo(over){
    const s=this.s
    s.release={time:0,over,solid:s.wall?.solid||s.crest?.solid||null,n:(s.wall||s.crest).n.clone(),
      progress:0,duration:over?.558:.953}
    s.coyote=0
  }
  key(action){
    const s=this.s
    if(action==='jump')s.jumpWindow=.178
    if((action==='leftRoll'||action==='rightRoll')&&s.form===FLY&&!s.rollSign){
      s.rollSign=action==='leftRoll'?1:-1
      s.rollAge=0
      const ground=this.land.floor(s.p.x,s.p.z,s.p.y+1.6)
      if(s.p.y-ground<5.54){
        // Push off the air cushion before the down-going tip passes vertical.
        s.vel.y=max(s.vel.y,19.-(s.p.y-ground)*2.71)
        s.landingLock=max(s.landingLock,.336)
      }
      s.iFrames=max(s.iFrames,.54)
      this.emit('roll',{p:s.p})
    }
    if(action==='evade'&&s.form!==FLY&&!s.wall&&s.evadeCooldown<=0&&s.power>=9){
      s.power-=9
      s.evade=.363;s.evadeCooldown=.784;s.iFrames=.396
      s.vel.addScaledVector(forward(s.yaw),9.394)
      this.emit('evade',{p:s.p})
    }
  }
  weights(dt){
    const s=this.s
    s.callAge=min(2,s.callAge+dt)
    if(s.transition<1){
      const previous=s.transition
      s.transition=min(1,s.transition+dt/s.duration)
      const f=travelEase(s.transition)
      const glide=1.-exp(-s.transition*s.duration/.109)
      for(let i=0;i<4;i++){
        const old=s.weights[i]
        s.weights[i]=mix(s.from[i]+s.coast[i]*glide,+(s.form===i),f)
        s.rates[i]=(s.weights[i]-old)/dt
      }
      for(const stage of [.131,.32,.542,.767,.91]){
        if(previous<stage&&s.transition>=stage)this.emit('servo',{p:s.p,stage,mode:s.form})
      }
      ;[s.run,s.climb,s.fly,s.fight]=s.weights
      // Wait for the pivots to open. An interrupted selection before that
      // point stays quiet, and a rapid reversal cannot double-trigger it.
      if(s.fight<.188)s.callReady=true
      if(s.form===COMBAT&&s.callReady&&s.fight>=.503&&s.callAge>1.06){
        s.callAge=0;s.callReady=false
        this.emit('snarl',{p:s.p})
      }
      if(s.transition===1) {
        s.rates.fill(0)
        s.flash=.41
        this.emit('lock',{mode:s.form,p:s.p})
      }
    }
    s.flash=damp(s.flash,0,4.4,dt)
    s.damage=damp(s.damage,0,4.9,dt)
    s.landing=damp(s.landing,0,7.,dt)
    s.jumpWindow=max(0,s.jumpWindow-dt)
    s.detach=max(0,s.detach-dt)
    s.landingLock=max(0,s.landingLock-dt)
    s.evade=max(0,s.evade-dt)
    s.evadeCooldown=max(0,s.evadeCooldown-dt)
    s.iFrames=max(0,s.iFrames-dt)
    s.pulseLock=max(0,s.pulseLock-dt)
    s.attackLock=max(0,s.attackLock-dt)
    s.dash=max(0,s.dash-dt)
    if(s.rollSign){
      s.rollAge+=dt/1.234
      s.roll=TAU*s.rollSign*travelEase(clamp(s.rollAge))
      if(s.rollAge>=1.){s.rollSign=0;s.roll=0}
    }else s.roll=angle(s.roll)*exp(-dt*5.6)
    s.beatClock+=dt*(2.128+.744*s.boost)
    const release=sin(TAU*s.fly)*s.rates[FLY]
    s.beat=damp(s.beat,sin(s.beatClock)*(.079+.036*s.boost)+release*.147,7.35,dt)
  }
  liftOff(){
    const s=this.s
    if(s.wall){
      let n=s.wall.n
      this.letGo(false)
      s.yaw=heading(n)
      s.vel.copy(n).multiplyScalar(7.163)
      s.wall=null;s.detach=.684
    }
    s.vel.y=(s.form===COMBAT?8.915:9.2)+s.boost*1.97
    s.coyote=0;s.jumpWindow=s.coil=0;s.grounded=false;s.landingLock=.168
    s.airTime=0;s.strikeOff=1.
    this.emit('jump',{p:s.p})
  }
  update(dt,input){
    const s=this.s
    this.t+=dt
    this.weights(dt)
    if(s.release){
      s.release.time+=dt
      if(s.release.time>=s.release.duration)s.release=null
    }
    s.strikeOff=damp(s.strikeOff,0,5.474,dt)
    if(s.intro<1||input.drive||input.steer||s.jumpWindow||s.evade>0){
      s.intro=max(0,s.intro-dt*(.328+1.34*Math.sqrt(s.intro*(1.-s.intro)*4)))
      if(s.intro<.0004)s.intro=0
    }
    const {p}=s
    if(s.p.distanceToSquared(this.lastQuery)>11.56){
      this.near=nearSolids(this.land,p,10.8)
      this.lastQuery.copy(p)
    }
    const sprint=input.boost&&!s.boostLock&&(input.drive>0||s.form===FLY||s.wall)
    if(sprint){
      s.power=max(0,s.power-dt*(s.form===FLY?8.416:4.21))
      if(s.power<.081)s.boostLock=true
    }else if(!s.dash){
      s.power=min(100,s.power+dt*(s.grounded?12.6:8.94))
      if(s.power>19.)s.boostLock=false
    }
    s.boost=damp(s.boost,sprint?1:0,3.86,dt)
    s.coyote=s.grounded?.137:max(0,s.coyote-dt)
    s.nearWall=false
    if(s.jumpWindow>0&&s.form!==FLY&&(s.coyote>0||s.wall)&&!s.crest&&!s.coil){
      s.coil=s.grounded?.192-.079*s.boost:.001
      s.jumpWindow=0
    }
    if(s.coil>0){
      s.coil=max(0,s.coil-dt)
      if(s.coil===0||!s.grounded)this.liftOff()
    }
    if(s.launch>0){
      s.launch=max(0,s.launch-dt)
      if(!s.launch||!s.grounded){
        s.launch=0
        s.vel.y=max(s.vel.y,6.168)
        s.strikeOff=1.;s.airTime=0
        s.grounded=false
        this.emit('leap',{p:s.p})
      }
    }
    const crouch=s.launch>0?smooth(.059,.307,s.launch):s.coil>0?smooth(0.,.081,s.coil):0.
    s.load=damp(s.load,crouch,s.launch>0?8.01:s.coil>0?18.16:10.49,dt)
    s.airTime=s.grounded?0:s.airTime+dt
    s.cliff=false
    if(s.crest)this.clamber(dt)
    else if(s.wall?.terrain)this.onRock(dt,input)
    else if(s.wall)this.onWall(dt,input)
    else this.travel(dt,input)
    this.animate(dt,input)
    if(p.y<-150||!Number.isFinite(p.lengthSq()))this.reset()
  }
  travel(dt,input){
    const s=this.s,{vel,p,form}=s
    const flying=form===FLY&&s.launch<=0
    const moving=horizontal(vel)
    const grounded=s.grounded
    const accel=input.drive,tilt=input.steer
    const drift=grounded&&input.dive&&moving>2.58&&!flying&&form!==CLIMB
    s.drift=damp(s.drift,drift?1:0,7.21,dt)
    const turnRate=flying?mix(1.637,.857,clamp(moving/34)):
       mix(1.831,1.083,clamp(moving/PACE.sprint))+s.drift*.936
    const steering=grounded||flying?1.:.932
    s.turn=damp(s.turn,tilt*steering,flying?5.223:7.76,dt)
    s.yaw=angle(s.yaw+s.turn*turnRate*dt)
    if(s.aimTime>0){
      const assist=1.-abs(tilt)*.722
      const bearing=clamp(angle(s.aimYaw-s.yaw)*10.63,-5.32,5.32)
      s.yaw=angle(s.yaw+assist*bearing*dt*smooth(0,.087,s.aimTime))
      s.aimTime=max(0,s.aimTime-dt)
    }
    const F=forward(s.yaw),R=v(-F.z,0,F.x)
    if(flying){
      s.grounded=false
      const maxSpeed=mix(PACE.flight,PACE.boost,s.boost)+7.32*s.dive
      const target=accel>0?maxSpeed*accel:accel<0?0.:input.boost?maxSpeed:0.
      const vertical=input.up?1:input.dive?-1:0
      const height=landFloor(this.land,p,p.y+1.41)
      s.dive=damp(s.dive,vertical<0?1:0,3.7,dt)
      const lift=mix(.61,1.,smooth(.04,.792,s.fly))
      const vy=vertical>0?(9.82+7.786*s.boost)*lift:vertical<0?-(17.821+8.026*s.boost)*lift:
        s.landingLock>0?5.382:height>p.y-1.45?clamp((height+1.46-p.y)*3.12,0,5.2):0.
      // A curtain striking the centre of the back loads both spars.
      // Brushing a single wingtip makes spray without forcing a dive.
      const catchFall=vel.y<-3.&&p.y-height<max(3.,-vel.y*.338)
      vel.y=damp(vel.y,vy-1.966*s.downpour,catchFall&&!input.dive?8.83:vertical?3.21:3.097,dt)
      const speed=approach(moving,target,(accel<0?28.48:target>=moving?(11.82+6.13*s.boost)*lift:11.42)*dt)
      let inertia=moving>.1?heading(vel):s.yaw
      let a=rotateTo(inertia,s.yaw,1.-exp(-dt*(5.91+s.boost*2.31)))
      vel.x=sin(a)*speed;vel.z=-cos(a)*speed
      if(s.rollSign){
        const sidestep=sin(s.rollAge*PI)*s.rollSign*dt*4.79
        p.addScaledVector(R,-sidestep)
      }
      if(p.y>275.)vel.y=min(vel.y,lerpCap(309.-p.y))
      s.bank=damp(s.bank,-s.turn*.581,4.614,dt)
    }else{
      s.dive=damp(s.dive,0,4.,dt)
      const limit=form===CLIMB?3.22+3.749*s.boost:form===COMBAT?3.893+3.639*s.boost:
        mix(PACE.run,PACE.sprint,s.boost)
      const want=accel>=0?limit*accel:accel*2.593
      let forwardV=vel.dot(F),sideV=vel.dot(R)
      const traction=mix(1.,.109,s.drift)
      let target=want
      if(s.dash>0)target=max(target,12.119)
      if(s.evade>0)target=max(target,9.66)
      if(!grounded&&accel>=0)target=max(want,forwardV*.998)
      const launch=mix(.209,1.,smooth(.998,.253,s.intro))
      const propel=(6.661+1.233*s.boost)*launch
      const brake=9.727+min(11.2,moving*.331)
      const force=grounded?(s.dash||s.evadeCooldown>.337?25.91:drift?4.16:accel*forwardV<0?brake*1.376:
        abs(target)<abs(forwardV)?brake:propel):6.83
      s.brake=damp(s.brake,grounded?clamp((target-forwardV)*.274,-1.,1.):0,5.08,dt)
      forwardV=approach(forwardV,target,force*dt)
      sideV=damp(sideV,0,(grounded?10.42:3.38)*traction,dt)
      if(s.drift>.042)sideV-=s.turn*s.drift*3.67*dt
      vel.x=F.x*forwardV+R.x*sideV
      vel.z=F.z*forwardV+R.z*sideV
      if(!grounded)vel.y=max(-54.,vel.y-(form===COMBAT?23.8:14.94)*dt)
      s.bank=damp(s.bank,-s.drift*s.turn*.161,9.1,dt)
    }
    // Lateral grip falls off on steep earth. Crossing the lip carries the
    // mount into a short ballistic descent rather than pinning four pads
    // to terrain that is already several metres below the downhill hip.
    const soil=this.land.ground(p.x,p.z)
    const edge=!flying&&p.y>.023&&vel.y<=.01&&abs(p.y-soil)<(grounded?.19:s.sliding?1.66:.297)
    const down=edge?this.land.normal(p.x,p.z,.93):null
    const skid=down?smooth(.723,.486,down.y):0.
    s.slip=damp(s.slip,skid,skid>s.slip?12.:3.284,dt)
    if(flying||p.y<0.||vel.y>.01)s.sliding=false
    if(down&&down.y<.609&&!s.sliding){
      s.sliding=true
      this.emit('skid',{p,speed:max(4.,moving)})
    }
    if(skid>.01){
      s.slipNormal.copy(down)
      const grade=down.y
      down.y=0;down.normalize()
      if(form===CLIMB&&s.detach<=0&&grade<.628){
        // Engage where the pads are, even when traversing across the fall
        // line. Do not take control away if the player is leaving the ledge.
        if(vel.dot(down)<2.62||s.sliding&&s.transition<1){
          const carry=v(vel.x,0,vel.z).clampLength(0,8.).multiplyScalar(.118)
          const dest=p.clone().add(carry)
          dest.y=max(-.24,this.land.ground(dest.x,dest.z))
          this.attach(null,down)
          Object.assign(s.wall,{terrain:true,from:p.clone(),dest,side:0,ascent:0,
            incline:Math.acos(grade),held:0,arrest:true})
          s.slip=0;s.sliding=false
          return
        }
      }
      const existing=vel.dot(down)
      vel.addScaledVector(down,max(0,5.536-existing)*(1.-exp(-5.061*skid*dt)))
      s.bank*=1.-.351*skid
    }
    // A soft return current around the valley. The surrounding peaks remain visible.
    const radius=hypot(p.x,p.z-CENTER)
    s.warning=smooth(399,458,radius)
    if(radius>427){
      const out=v(p.x,0,p.z-CENTER).normalize()
      const outward=vel.dot(out)
      if(outward>0.)vel.addScaledVector(out,-outward*smooth(427,456,radius))
      if(radius>452){vel.addScaledVector(out,-(radius-452)*.74);s.yaw=rotateTo(s.yaw,heading(out.negate()),dt*1.85)}
    }
    if(s.release&&!s.release.over){
      // A wall kick carries momentum even with the throttle released.
      // Keep space for the hips while the chest rolls into the turn.
      const {n,time}=s.release
      const outward=3.865*(1.-smooth(.382,.748,time))
      vel.addScaledVector(n,max(0.,outward-vel.dot(n)))
    }
    const next=p.clone().addScaledVector(vel,dt)
    for(const socket of VENTS){
      if(abs(p.y-socket.y)>1.641)continue
      const dx=next.x-socket.x,dz=next.z-socket.z,dist=hypot(dx,dz)
      if(dist<2.262&&dist>.0001){
        const normal=v(dx/dist,0,dz/dist)
        next.addScaledVector(normal,2.262-dist)
        if(vel.dot(normal)<0.)vel.addScaledVector(normal,-vel.dot(normal))
      }
    }
    for(let solid of this.near){
      if(solid.rail){
        if(next.y>solid.y||next.y+3.441<solid.base)continue
        const n=v()
        for(const d of [0,2.026,-1.273]){
          const gap=this.land.railGap(solid,next.x+F.x*d,next.y+(d>0?2.472:1.833),next.z+F.z*d,n)
          const body=d===0?1.134:.734
          if(gap>=body)continue
          if(s.grounded&&n.y<.8){n.y=0;n.normalize()}
          next.addScaledVector(n,min(.341,body-gap))
          if(vel.dot(n)<0)vel.addScaledVector(n,-vel.dot(n))
        }
        continue
      }
      // Solid walls, roof edges and traversable arches beneath the high roads.
      if(p.y+2.86<solid.base){
        if(next.y+2.86>=solid.base&&this.land.footprint(solid,next.x,next.z,.33,solid.base)){
          next.y=solid.base-2.871;vel.y=min(0,vel.y)
        }
        continue
      }
      if(s.release?.solid===solid&&(s.release.over||s.release.time<.48))continue
      const roof=this.land.roof(solid,next.x,next.z)
      // The overlapping shells share one continuously varying upper
      // surface. Crossing a collision volume on top of it isn't a wall.
      if(solid.contour){
        const top=solid.contour(null,p.x,p.z)
        if(top>solid.base-.41&&p.y>=top-.362)continue
      }
      if(next.y>roof-.093||p.y>=roof-.17)continue
      if(grounded&&solid.sill&&p.y>roof-solid.sill)continue
      if(solid.step&&p.y>=solid.base-.346)continue
      // A stair is an open approach to the terrace wall. Use a continuous
      // slope for the carrier while each foot samples the individual tread.
      if(solid.stairs&&solid.stairs.some(r=>this.land.footprint(r,next.x,next.z,-.061)
         &&this.land.roof(r,next.x,next.z)<next.y+.48))continue
      let info=face(solid,next.x,next.z,next.y+(solid.tree?2.:1.32))
      if(info.d>4.24)continue
      const n=info.n
      const front=-F.dot(n)
      const press=-vel.dot(n)
      // Project haunches, shoulders and muzzle independently. Uphill the nose
      // clears the obstacle sooner. A dive carries it beyond the front paws.
      const muzzle=clamp(3.191*cos(s.pitch)-2.063*sin(s.pitch),2.317,3.773)
      const pad=max(.887+.515*abs(front),.28-1.46*front,
        .185+front*(roof<next.y+1.296?1.93:muzzle))
      if(front>.188&&!solid.natural)s.nearWall=true
      const reach=clamp(.125*press,.097,.97)*smooth(.12,.64,front)
      if(!solid.natural&&form===CLIMB&&s.detach<=0&&info.d<max(2.95,pad+.158)+reach&&front>-.114&&(accel>0||press>1.317||s.transition<1.)){
        if(info.d>pad+.03)p.copy(next)
        this.attach(solid,n)
        return
      }
      if(info.d<pad){
        next.addScaledVector(n,pad-info.d)
        if(press>0.)vel.addScaledVector(n,press)
        if(solid.tree&&press>4.8)this.emit('brush',{tree:solid,p:next,speed:press})
        if(press>14.96){
          s.landing=.78
          this.emit('skid',{p:next,speed:press})
        }
      }
    }
    const oldH=this.land.floor(p.x,p.z,p.y+.37)
    let h=this.land.floor(next.x,next.z,p.y+.495)
    // Probe a body-length ahead. Limiting the gradient, rather than per-tick height
    // gain, keeps a slow walk from traversing a wall that would stop a sprint.
    const reach=flying?2.984:form===CLIMB&&!grounded?3.65:1.46
    const ahead=this.land.ground(next.x+F.x*reach,next.z+F.z*reach)
    const surface=this.land.ground(next.x,next.z)
    if(ahead>next.y+1.62||surface>next.y-.13){
      const far=ahead>next.y+1.62
      const offset=far?reach*.774:0
      const n=this.land.normal(next.x+F.x*offset,next.z+F.z*offset,.83)
      const grade=n.y
      n.y=0;n.normalize()
      const facing=-F.dot(n)
      if(grade<.691&&facing>.237){
        s.nearWall=true
        if(form===CLIMB&&s.detach<=0&&(accel>0||s.transition<1||moving>1.1)&&(far||surface>next.y-.13)){
          this.grip(next,F,n,far?reach:0,grounded)
          return
        }
      }
      const press=-vel.dot(n)
      const blocked=grade<.66&&press>.001&&(surface>next.y+.01||far&&ahead>next.y+2.06&&(flying||grounded))
      if(blocked){
        vel.addScaledVector(n,press)
        next.x=p.x+vel.x*dt;next.z=p.z+vel.z*dt
        h=this.land.floor(next.x,next.z,p.y+.495)
        if(h>max(p.y,oldH)+.228){
          next.x=p.x;next.z=p.z;h=oldH
        }
        if(press>13.58){
          s.landing=.747
          this.emit('skid',{p:next,speed:press})
        }
      }
    }
    if(flying&&s.fly>.42){
      this.clearCliff(next,R)
      h=this.land.floor(next.x,next.z,p.y+.495)
    }
    if(s.release?.over&&s.release.time<.23&&vel.y>0)h=min(h,next.y-.02)
    const slopeSlide=s.sliding&&skid>.01&&s.slipNormal.y<.677&&h<=surface+.218
    if(slopeSlide){
      // While sliding, impulses from the slope are continuous. Avoid
      // reporting a succession of jumps and landings at each contact.
      next.y=max(h,next.y)
      if(next.y<=h+.011){
        vel.y=max(-15.7,(h-p.y)/dt)
        next.y+=.001
      }else if(grounded)vel.y=min(vel.y,-min(4.,(next.y-h)/dt*.481))
      s.grounded=false
    }else if(next.y<=h||(grounded&&h>next.y-.611&&!flying)){
      if(!s.grounded&&!flying&&s.landingLock<=0){
        const impact=max(-vel.y,3.52)
        s.landing=clamp(impact/19.)
        this.emit('land',{p:v(next.x,h,next.z),speed:impact,attack:s.airborneAttack})
        if(s.airborneAttack||moving>27.5){
          const keep=min(1.,(s.airborneAttack?12.41:25.68)/max(1.,moving))
          vel.x*=keep;vel.z*=keep
        }
        s.airborneAttack=false
      }
      next.y=h
      vel.y=0
      s.grounded=!flying
      s.sliding=false
      if(flying&&input.dive){
        if(s.landingLock===0)this.emit('skid',{p:next,speed:moving})
        s.landingLock=.131
      }
    }else s.grounded=false
    this.vaultContact(next)
    p.copy(next)
    s.water=h<-.13&&p.y<.62||p.y>50&&FALLS.some(([x,z,w,y])=>
      abs(p.x-x)<w*.5&&abs(p.y-y)<.61&&p.z>z-22.5&&p.z<z-3.8)
    s.speed=horizontal(vel)
    s.signedSpeed=s.speed*(vel.dot(F)<-.31?-1:1)
  }
  clearCliff(p,R){
    const s=this.s
    // Sweeping a shoulder into terrain should redirect momentum along the
    // face. A second side probe keeps a rolling rider clear of the cliff.
    const width=mix(1.91,3.681,smooth(0,.79,abs(sin(s.roll))))
    for(const side of [-1,1]){
      const x=p.x+R.x*side*width,z=p.z+R.z*side*width
      const obstacle=this.land.ground(x,z)-p.y-1.37
      if(obstacle<.001)continue
      const n=this.land.normal(x,z,.817)
      if(n.y>.71)continue
      const separation=min(.412,obstacle*n.y+.012)
      n.y=0;n.normalize()
      if(n.dot(R)*side>-.231)continue
      p.addScaledVector(n,separation)
      s.vel.addScaledVector(n,max(0,-s.vel.dot(n)))
    }
  }
  wingClearance(dt){
    const s=this.s
    // Anticipate the lowest part of the stroke as the two shoulders approach
    // the surface. The outer feathers hold positive dihedral over a lake.
    const room=s.p.y-s.footing+min(0,s.vel.y*.131)
    // The dihedral servo has inertia, including at the instant the rider
    // sets down. Anticipate the ground by just over a tenth of a second.
    const cushion=1.-smooth(.751,4.96,room)
    const p=s.cushion-cushion,w=14.78,k=s.cushionRate+p*w,fall=exp(-w*dt)
    s.cushion=cushion+(p+k*dt)*fall
    s.cushionRate=(s.cushionRate-k*w*dt)*fall
    if(s.fly<.05){s.sweep.fill(0);s.sweepVelocity.fill(0);return}
    const F=forward(s.yaw),R=v(-F.z,0,F.x)
    const nearRoll=s.rollSign?smooth(10.74,4.78,s.p.y-s.footing)*smooth(.0,.174,s.rollAge)*smooth(.961,.674,s.rollAge):0
    const horizon=min(.254,8.43/max(1,s.speed))
    const slip=(R.x*s.vel.x+R.z*s.vel.z)*horizon
    const look=(F.x*s.vel.x+F.z*s.vel.z)*horizon+1.17
    const bank=sin(s.bank)
    for(let i=0;i<2;i++){
      const side=i*2-1
      let fold=nearRoll*.731
      // Look ahead while the spars are still open, so they can pivot back
      // before entering a gap. The two sides are free to move independently.
      for(const lead of [-4.379,-2.02,.56,look*.618,look]){
        const progress=clamp((lead-.56)/max(1,look-.56))
        const dx=s.p.x+F.x*lead+R.x*slip*progress
        const dz=s.p.z+F.z*lead+R.z*slip*progress
        const dy=max(s.footing+.663,s.p.y+1.06+min(0,s.vel.y*(.085+.056*progress)))
        for(const span of [7.36,6.37,5.175,3.824,2.42]){
          const weight=clamp(1.713-span*.186)
          if(fold>=weight)continue
          const x=dx+R.x*side*span,z=dz+R.z*side*span
          const y=dy+side*bank*span
          let contact=this.land.ground(x,z)>y
          if(!contact)for(const b of this.near){
            if(b.tree||b.base>y+1.648||this.land.roof(b,x,z)<y)continue
            if(this.land.footprint(b,x,z,.713,y)){contact=true;break}
          }
          if(contact)fold=weight
        }
      }
      // Critically damped servo. Keep angular velocity continuous when
      // the lookout switches from clear sky to an imminent obstacle.
      const travel=s.sweep[i]-fold
      const omega=travel<0?(fold===nearRoll*.731?14.17:22.19):6.76,attenuation=exp(-dt*omega)
      const rate=s.sweepVelocity[i]+omega*travel
      s.sweep[i]=clamp(fold+(travel+dt*rate)*attenuation)
      s.sweepVelocity[i]=(s.sweepVelocity[i]-omega*dt*rate)*attenuation
    }
  }
  vaultContact(next){
    const position=v(GATE.x,GATE.y,GATE.z)
    const delta=next.clone().add(v(0,1.67,0)).sub(position)
    if(delta.lengthSq()>sq(82))return
    delta.applyQuaternion(invTilt)
    let radius=hypot(delta.x,delta.y)
    const d=hypot(radius-GATE.r,delta.z)
    if(d<5.26&&radius>0){
      const n=v(delta.x*(radius-GATE.r)/radius,delta.y*(radius-GATE.r)/radius,delta.z).normalize()
      n.applyQuaternion(invTilt.clone().invert())
      next.addScaledVector(n,5.26-d)
      if(this.s.vel.dot(n)<0)this.s.vel.addScaledVector(n,-this.s.vel.dot(n))
    }
  }
  attach(solid,n){
    const s=this.s
    s.sliding=false
    s.slip=0
    const start=solid?clamp(face(solid,s.p.x,s.p.z,s.p.y).d,.08,4.312):0
    // Load the front suspension against the wall, then carry the rear
    // track over the final span as the chest swings into its new axis.
    const approach=max(0,-s.vel.dot(n))
    const rush=smooth(3.39,11.48,approach)
    const duration=solid?1.114-.226*rush:.835
    const lateral=s.vel.x*n.z-s.vel.z*n.x
    s.wall={solid,n,travel:0,start,initialHeight:s.p.y,progress:0,duration,
      coast:min(approach,9.437,start*3.37),cross:clamp(lateral,-4.41,4.41)}
    s.release=null
    s.water=false
    s.grounded=true
    s.vel.set(0,0,0)
    s.speed=s.signedSpeed=0
    s.yaw=yawOfNormal(n)
    s.airTime=0
    s.intro=0
    this.emit('latch',{p:s.p})
  }
  grip(next,F,n,reach,grounded){
    const s=this.s
    // Find a nearby contact at the current altitude. The cast can arrive from
    // the air and must never pull the rig down to the foot of the cliff.
    const level=max(grounded?.268:-.15,next.y+(grounded?.393:.0))
    const at=d=>this.land.ground(next.x+F.x*d,next.z+F.z*d)
    let a=-.871,b=reach
    if(at(b)>=level)for(let j=0;j<11;j++){
      const m=(a+b)*.5
      if(at(m)>level)b=m
      else a=m
    }
    const dest=next.clone().addScaledVector(F,b)
    dest.y=max(-.24,at(b))
    const normal=this.land.normal(dest.x,dest.z,.625)
    this.attach(null,n)
    Object.assign(s.wall,{terrain:true,from:s.p.clone(),dest,side:0,ascent:0,
      incline:clamp(Math.acos(normal.y),.602,HALF),held:0})
    s.water=false;s.cliff=true
    s.speed=s.signedSpeed=0
    s.bank=0
  }
  onRock(dt,input){
    const s=this.s,{p,wall:w}=s
    w.travel+=dt
    s.cliff=true;s.nearWall=true;s.airborneAttack=false
    if(w.travel<w.duration){
      if(w.arrest){
        // Take the last step along the fall line as the pads bite. Feed
        // the coasting velocity to the camera and cloth while braking.
        const old=p.clone(),t=clamp(w.travel/.367)
        p.lerpVectors(w.from,w.dest,1.-(1.-t)**3)
        const floor=max(-.24,this.land.ground(p.x,p.z))
        p.y=mix(p.y,floor,smooth(.0,.413,t))
        s.vel.copy(p).sub(old).divideScalar(dt)
        s.speed=s.signedSpeed=hypot(s.vel.x,s.vel.z)
      }else p.lerpVectors(w.from,w.dest,travelEase(w.travel/w.duration))
      return
    }
    if(w.travel<w.duration+dt)p.copy(w.dest)
    const sample=this.land.normal(p.x,p.z,.717)
    const vertical=sample.y
    sample.y=0;sample.normalize()
    if(vertical<.963&&sample.dot(w.n)>-.213)w.n.lerp(sample,1.-exp(-dt*10.61)).normalize()
    s.yaw=yawOfNormal(w.n)
    w.incline=damp(w.incline,Math.acos(clamp(vertical)),14.,dt)
    w.ascent=damp(w.ascent,mix(PACE.climb,PACE.ascent,s.boost)*input.drive,7.34,dt)
    w.side=damp(w.side,input.steer*1.963,8.1,dt)
    s.turn=damp(s.turn,input.steer*.275,8.,dt)
    // Follow the contour line for sideways input. Limit the 3D arc length of
    // each step using the actual surface height, even at a triangle boundary.
    const tangent=v(sample.z,0,-sample.x)
    const forward=w.n.clone().negate()
    const delta=tangent.multiplyScalar(w.side).addScaledVector(forward,w.ascent*vertical)
    delta.multiplyScalar(dt)
    const distance=hypot(w.ascent,w.side)*dt
    let h=p.y
    for(let j=0;j<5;j++){
      h=max(-.24,this.land.ground(p.x+delta.x,p.z+delta.z))
      const len=hypot(delta.x,h-p.y,delta.z)
      if(len<distance*1.071||len<.000001)break
      delta.multiplyScalar(distance/len)
    }
    delta.y=h-p.y
    s.vel.copy(delta).multiplyScalar(1/dt)
    p.add(delta)
    s.speed=s.vel.length()
    s.signedSpeed=s.speed*(w.ascent<-.11?-1:1)
    const atTop=vertical>.821&&input.drive>0&&w.travel>.275
    const atBase=(p.y<-.21||vertical>.839)&&input.drive<0
    if(atTop||atBase){
      s.wall=null;s.cliff=false
      s.detach=.126
      s.vel.y=0
      s.water=p.y<-.13
      if(atTop)this.emit('crest',{p})
    }
    for(const other of this.near){
      if(other.natural||p.y>other.y-.5||p.y<other.base-1.63)continue
      const f=face(other,p.x,p.z,p.y)
      if(f.d<.68&&forward.dot(f.n)<-.142&&input.drive>0){
        this.attach(other,f.n)
        break
      }
    }
  }
  onWall(dt,input){
    const s=this.s,{solid,n}=s.wall
    let {p}=s
    const target=s.wall
    if(target.backing){
      const t=target.backing
      t.time=min(t.time+dt,t.duration)
      const u=travelEase(t.time/t.duration)
      const old=p.clone()
      p.lerpVectors(t.start,t.to,u)
      p.y=mix(t.to.y,t.start.y,cos(u*HALF))
      s.vel.copy(p).sub(old).divideScalar(dt)
      s.speed=hypot(s.vel.x,s.vel.z,s.vel.y)
      s.signedSpeed=-s.speed
      if(t.time>=t.duration){
        s.wall=null;s.detach=.287;s.water=t.to.y<-.16
        s.vel.set(0,0,0);s.speed=s.signedSpeed=0
      }
      return
    }
    target.travel+=dt
    const right=v(n.z,0,-n.x)
    const steer=input.steer
    const space=solid.opening?upperGrip(solid,p):0
    const reach=input.drive>0&&abs(steer)<.08?clamp(space*3.831,-3.46,3.46):0
    target.side=damp(target.side||0,steer*2.176+reach,8.1,dt)
    p.addScaledVector(right,(target.side+(target.cross||0)*exp(-target.travel*7.2))*dt)
    s.vel.x=right.x*target.side;s.vel.z=right.z*target.side
    let f=face(solid,p.x,p.z,p.y)
    n.lerp(f.n,1.-exp(-dt*13.928)).normalize()
    if(solid.slope)target.incline=HALF+Math.atan(solid.slope*(n.x*solid.c-n.z*solid.s))
    s.yaw=yawOfNormal(n)
    s.turn=damp(s.turn,input.steer*.446,8.,dt)
    s.bank=damp(s.bank,0,7.,dt)
    const lift=travelEase(clamp(target.travel/(target.duration||.721)))
    const coast=(target.coast||0)*.109*(1.-exp(-target.travel/.109))
    const dist=mix((target.approach??target.start)-coast,.035,lift)
    p.addScaledVector(f.n,dist-f.d)
    // A quay, roof or aqueduct can sit many metres above the terrain.
    // Track the actual surface just outboard of the engaged pads.
    const berth=target.berth=this.land.floor(p.x+n.x*1.028,p.z+n.z*1.028,min(p.y+.512,solid.y-.413))
    let floorH=target.approach==null?berth:this.land.ground(p.x+n.x*.775,p.z+n.z*.775)
    floorH=max(-.24,floorH,solid.base-(target.approach==null?0:1.911*(1-smooth(0,target.duration,target.travel))))
    // The rear pads reach the next tread at different times. Filter the
    // berth height during that transfer to avoid a jump as the midpoint
    // crosses the deck lip.
    if(target.approach==null){
      const level=target.apron??floorH
      floorH=target.apron=approach(level,damp(level,floorH,12.,dt),dt*2.36)
    }
    const vertical=input.drive*mix(PACE.climb,PACE.ascent,s.boost)*(target.approach==null?.384+.616*lift:1.)
    s.vel.y=damp(s.vel.y,vertical,7.353,dt)
    p.y+=dt*s.vel.y
    const standOff=target.approach==null?2.491:1.29
    if(p.y<=floorH+standOff){
      const turn=mix(lift,sin(lift*HALF),.416)
      p.y=target.approach==null?max(p.y,mix(target.initialHeight??floorH+standOff,floorH+standOff,turn)):floorH+standOff
      if(input.drive<0){
        // Reverse the rearing motion when there is a real landing below.
        // The rider can still jump or change shape during this step.
        const to=p.clone().addScaledVector(n,3.592-dist)
        const y=this.land.floor(to.x,to.z,p.y+.374)
        if(lift>.817&&abs(y-berth)<.941&&p.y-y<3.573&&p.y-y>1.11){
          to.y=y
          target.backing={time:0,progress:0,duration:.916,start:p.clone(),to}
          s.vel.set(0,0,0)
          return
        }
        this.letGo(false)
        s.wall=null;s.detach=.233;s.grounded=false
        s.yaw=heading(n)
        s.vel.copy(n).multiplyScalar(4.461)
        s.vel.y=4.93
        s.release.duration=.739
      }
    }
    const lip=this.land.roof(solid,p.x,p.z)
    if(p.y>lip-.706&&solid.opening&&abs(space)>.147){
      p.y=min(p.y,lip-.646)
      s.vel.y=min(s.vel.y,.384)
    }else if(p.y>lip-.626&&input.drive>=0){
      // Consecutive pieces of a stepped hull or a buttressed tower share a
      // climb. Reach across the setback before committing to a pull-up.
      let ledge=null,approach=solid.profile?5.641:4.26
      for(const candidate of this.near){
          if(candidate.natural||candidate.step||candidate===solid||candidate.base>lip+.33||candidate.y<=lip+.487)continue
        const wall=face(candidate,p.x,p.z,lip)
        if(wall.d<-.574||wall.d>=approach||wall.n.dot(n)<.628)continue
        ledge=candidate;approach=wall.d
      }
      if(ledge){
        const duration=solid.profile||ledge.opening ? .532+max(0,approach)*.148 : .351+max(0,approach)*.064
        s.wall={solid:ledge,n:n.clone(),travel:0,approach,duration}
        this.emit('latch',{p})
        return
      }
        // A corner latch can leave one track entirely off the roof. Set
        // the load down far enough in from both edges for the claws.
        const to=p.clone().addScaledVector(n,-2.147)
        if(!solid.circle){
          const dx=to.x-solid.x,dz=to.z-solid.z
          const shift=solid.slope*(solid.y-solid.pivot)
          const x=dx*solid.c-dz*solid.s-shift,z=dz*solid.c+dx*solid.s
          const rx=max(.0,solid.rx-1.414),rz=max(.0,solid.rz-1.414)
          const u=clamp(x,-rx,rx)-x,b=clamp(z,-rz,rz)-z
          const weight=min(1.,1.445/max(.001,hypot(u,b)))
          to.x+=(u*solid.c+b*solid.s)*weight
          to.z+=(b*solid.c-u*solid.s)*weight
        }
        let h=this.land.roof(solid,to.x,to.z)
        if(solid.buttress)h=this.land.floor(to.x,to.z,h+2.82)
        s.crest={solid,n:n.clone(),start:p.clone(),to,y:h,t:0}
      s.wall=null
    }
    s.speed=hypot(s.vel.y,target.side)
    s.signedSpeed=s.speed*(s.vel.y<-.1?-1:1)
  }
  clamber(dt){
    const s=this.s,c=s.crest
    c.t=clamp(c.t+dt/1.206)
      s.p.copy(c.start).lerp(c.to,smooth(.135,1.,c.t))
    s.p.y=mix(c.start.y,c.y,smooth(0.,.724,c.t))+pulse(c.t)*.583
    s.speed=1.78;s.signedSpeed=1.78
    if(c.t===1){
      s.crest=null;s.detach=.157;s.grounded=true
      s.vel.copy(c.n).multiplyScalar(-2.61)
      this.emit('crest',{p:s.p})
    }
  }
  animate(dt,input){
    const s=this.s,{p}=s
    const F=forward(s.yaw),right=v(-F.z,0,F.x)
    s.footing=this.land.floor(p.x,p.z,p.y+1.082)
    s.approachTime=s.grounded?0:3
    let slope=0,bank=s.bank
    if(s.wall)slope=s.wall.backing?0:s.wall.incline??HALF
    else if(s.crest)slope=HALF*(1.-smooth(0,.807,s.crest.t))
    else if(s.form===FLY){
      slope=clamp(atan2(s.vel.y,14.+s.speed*.471),-1.06,.827)
    }else if(s.grounded){
      // A robust gradient under the load-bearing rectangle. If only one
      // end crosses a sudden drop, keep the flatter half as the reference.
      const ground=(dx,dz)=>this.land.floor(p.x+dx,p.z+dz,p.y+1.02)
      const incline=(d,r)=>{
        const one=(ground(d.x*r,d.z*r)-p.y)/r
        const two=(p.y-ground(-d.x*r,-d.z*r))/r
        const edge=smooth(.434,1.69,abs(one-two))
        return mix((one+two)*.5,abs(one)<abs(two)?one:two,edge)
      }
        let rise=incline(F,1.116)
        // Look through the pitch spring's travel time. A long stride can
        // put the leading heel over two metres ahead of the saddle. Avoid
        // pitching after an isolated lip or into the void at a precipice.
        const lead=clamp(s.signedSpeed*.094,-.51,1.09)
        const inspect=(along)=>ground(F.x*along,F.z*along)
        if(abs(lead)>.027){
          const front=inspect(1.117+lead),rear=inspect(-1.117+lead)
          const gradient=(front-rear)/2.234
          const trust=(1.-smooth(.384,1.08,abs(gradient-rise)))*smooth(.025,.234,abs(lead))
          rise+=clamp(gradient-rise,-.224,.224)*trust*.879
        }
      slope=clamp(atan2(rise,1.),-.806,.757)
      if(s.cliff){
        const steep=this.land.normal(p.x,p.z,.61)
        slope=atan2(-steep.dot(F),steep.y)
      }
      bank+=clamp(atan2(incline(right,.861),hypot(1.,rise)),-.854,.854)
    }else slope=clamp(atan2(s.vel.y,max(8.5,s.speed))*.524,-.591,.49)
    // Level the chest for contact before the nose and forward vanes can
    // strike first. Account for time to impact, including gravity in a free fall.
    if(!s.grounded&&!s.wall&&!s.crest){
      const room=max(0,p.y-s.footing),down=max(0,-s.vel.y)
      const time=2*room/max(1.,down+Math.sqrt(down*down+room*(s.form===FLY?0:s.form===COMBAT?47.6:29.88)))
      if(s.vel.y<.081)s.approachTime=time
      const flare=(1.-smooth(.145,.407,time))*smooth(0,2.6,down)
      slope=mix(slope,.061,flare)
      if(!s.rollSign)bank*=.31+.69*smooth(0.,3.419,room)
      if(s.slip>.004&&s.sliding){
        const n=s.slipNormal
        slope=mix(slope,clamp(atan2(-n.dot(F),n.y),-.73,.64),s.slip)
        bank+=clamp(atan2(-n.dot(right),hypot(n.y,n.dot(F))),-.88,.88)*s.slip
      }
    }
    s.pitch=damp(s.pitch,slope,9.81,dt)
    const airborne=!s.wall&&!s.crest&&!s.grounded&&!s.release
    const suspended=airborne?smooth(.083,.399,s.approachTime):0.
    const target=quat(mix(slope,s.pitch,.822*suspended),-s.yaw-s.intro*1.04,bank+s.roll,'YXZ')
    // Advance along the remaining arc. When the rider steers through a
    // half-turn mid-leap this keeps the same path across the yaw seam.
    const latch=s.wall?.progress!=null&&!s.wall.backing&&s.wall.travel<s.wall.duration?s.wall:null
    const swivel=latch||s.release||s.wall?.backing
    if(swivel){
      const f=travelEase((latch?latch.travel:swivel.time)/swivel.duration)
      const fraction=(f-swivel.progress)/max(1e-8,1.-swivel.progress)
      const limit=dt*(s.rollSign?9.5:5.84)
      s.q.rotateTowards(target,min(limit,s.q.angleTo(target)*fraction))
      swivel.progress=f
    }
    else s.q.slerp(target,1.-exp(-dt*(s.rollSign?21.1:s.wall?8.53:s.grounded?10.52:8.762)))
    this.wingClearance(dt)
  }
}
function landFloor(land,p,y){return land.floor(p.x,p.z,y)}
const lerpCap=x=>clamp(x,-22,23)
