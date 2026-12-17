import * as T from 'three'
import {Rig} from './forge.js'
import {Fabricator} from './fabricate.js'
import {chassis,head,tail} from './chassis.js'
import {legs,solveLeg} from './limbs.js'
import {footing} from './footing.js'
import {wings,poseWings} from './wings.js'
import {poseMane} from './mane.js'
import {focus} from './eyes.js'
import {pressure} from './voice.js'
import {rider,poseRider} from './rider.js'
import {face,FLY} from './motion.js'
import {v,PI,TAU,clamp,sin,cos,mix,min,max,abs,smooth,repeat,damp,quat,pulse,angle} from './math.js'

export class Vesper {
  constructor(e) {
    const r=this.rig=new Rig(new Fabricator())
    const trunk=this.trunk=r.bone(r.root,[0,1.77,0])
    this.panels=chassis(r,trunk)
    this.head=head(r,trunk)
    this.tail=tail(r,trunk)
    this.legs=legs(r)
    this.wings=wings(r,trunk)
    this.rider=rider(r,trunk)
    r.seal(e.scene,tex=>e.material('RIG HARD MOUNT TWOSIDE',tex),'Vesper')
    e.cast(r.mesh,2)
    this.phase=0
    this.lean=0
    this.spin=0
    this.tuck=0
    this.bound=0
    this.impact=0
    this.push=0
    this.brake=0
    this.bracing=0
    this.scarfPhase=0
    this.gait=0
    this.curl=this.bite=this.drag=0
    this.support=1
    this.gallop=0
  }
  resetFeet(){
    this.rider.body.fold=this.rider.body.follow=undefined
    for(const {nodes} of this.rider.tails)for(const b of nodes)b.flow=null
    for(const l of this.legs){
      l.ready=l.planted=false
      l.footNormal.set(0,1,0);l.toeSpring=0
    }
    for(const n of this.tail.nodes)n.lift=n.sway=0
    this.tuck=this.impact=this.gait=this.gallop=this.lean=this.phase=this.bound=0
    this.drag=this.curl=this.bite=this.spin=this.push=this.brake=this.bracing=0;this.heading=undefined
    this.support=1
  }
  update(state,dt,time,land,step){
    const {rig:r,trunk}=this
    const {p,q,speed=0,signedSpeed=speed,turn=0,climb=0,fly=0,fight=0,hit=0,kick=0,wall=false,grounded=true}=state
    // Include the turn away from the opening vista. The feet need to pivot
    // even when there is no travel input yet, e.g. on a first form change.
    const heading=freeYaw(q,state.yaw||0)
    const yawRate=angle(heading-(this.heading??heading))/max(.001,dt)
    this.heading=heading
    const free=grounded&&!wall&&!state.crest
    const spin=this.spin=free?damp(this.spin,clamp(yawRate,-2.39,2.39)*(1.-(state.drift||0)),18,dt):0
    const pace=Math.hypot(speed,spin*1.31)
    const pivoting=smooth(.072,1.953,abs(spin))*(1.-smooth(.21,6.11,speed))
    const run=this.gait=damp(this.gait,smooth(.023,.652,pace),15.27,dt)
    const sprint=this.gallop=damp(this.gallop,smooth(4.14,11.82,speed),5.6,dt)
    // Reach for the ground just ahead of impact. Stagger the weight transfer
    // between the feet and the sprung mass of the torso on takeoff and landing.
    const airborne=!grounded&&!wall&&!state.crest
    const flying=state.form===FLY&&airborne
    const depart=smooth(.007,.267,state.airTime)
    const arrival=flying||!airborne?0:1.-smooth(.117,.529,state.approachTime??3.)
    const bracing=this.bracing=airborne?damp(this.bracing,arrival,arrival>this.bracing?19.13:6.14,dt):0
    const air=airborne?(1.-bracing):0.
    // An open wing is independent of the weight on the feet. The leg
    // mechanisms extend in time to brace even if the wings are still out.
    const folding=smooth(.139,.927,fly)*depart*air
    const tuck=this.tuck=damp(this.tuck,folding,grounded?19.73:bracing>.05?14.13:7.633,dt)
    const bound=this.bound=damp(this.bound,depart*air*(1.-folding),grounded?19.71:12.24,dt)
    this.support=damp(this.support,1.-air,air>.439?8.316:13.67,dt)
    const strideWeight=this.support*run
    const landing=this.impact=damp(this.impact,state.landing,15.,dt)
    const load=state.load||0
    // A sprung shoulder follows the initial push at ground contact. Keep
    // the pitch and travel continuous across the last supporting footfall.
    const push=this.push=damp(this.push,state.strikeOff||0,14.17,dt)
    const drive=this.brake=damp(this.brake,free?(state.brake||0):0,13.94,dt)
    this.scarfPhase+=dt*(1.96+run*.853+fly*.74)
    r.root.position.copy(p)
    // Aerial rotation is about the bearing between the shoulders, not the feet.
    if(tuck>0){
      const offset=v(0,1.91,0).applyQuaternion(q)
      r.root.position.addScaledVector(offset,-tuck)
      r.root.position.y+=1.91*tuck
    }
    r.root.quaternion.copy(q)
    // Project the stride onto the actual travel tangent. Shorten the stride
    // when traversing so the inboard toes always clear the opposite limb.
    const rise=wall?(wall.terrain?wall.ascent:state.vel.y):0
    const tangent=wall?Math.hypot(wall.side||0,rise):0
    const sideStride=tangent>.081?(wall.side||0)/tangent:0
    const upStride=tangent>.081?rise/tangent:1
    const arcShortening=.148*smooth(.32,1.79,abs(spin))*smooth(1.91,4.,speed)*(1.-smooth(7.,11.,speed))
    const measured=(1.-smooth(2.79,4.392,pace))*(1.-climb)+climb
    const catchWall=wall?(1.-climb)*smooth(0.,.238,wall.travel):0
    const gaitLength=mix(mix(2.42,3.824,smooth(.51,3.541,pace)),7.84,sprint)*
      mix(.322,1.,smooth(0.,1.783,pace))*
      (1.-climb*.268-catchWall*.216)*(1.-.214*abs(sideStride))*(1.-.479*pivoting-arcShortening)
    const advance=wall?speed:signedSpeed<0?-pace:pace
    this.phase=repeat(this.phase+dt*advance/gaitLength*this.support,1)
    const cyc=this.phase*TAU
    this.lean=damp(this.lean,turn,5.1,dt)
    const stand=sin(1.629*time)+.14*sin(3.258*time+.8)
    // Four-beat walk, diagonal trot and a gathered gallop. Change the
    // suspension frequency with the footfall sequence, not the world clock.
    const trot=mix(.074,.039,measured)*cos(cyc*2+.23)
    const bounce=strideWeight*mix(trot,.114*cos(cyc+.89)-.024*sin(2*cyc),sprint)
    const ride=mix(cos(cyc*2+.076),cos(cyc+.489),sprint)*strideWeight
    const shoulder=strideWeight*((.052+.028*measured)*(1.-.71*sprint))*sin(cyc-.372)
    const arch=.028*stand+(1.-tuck)*bounce-.354*landing-.087*fight-.219*climb+.087*hit-.263*load+.114*push
      -strideWeight*(.031+.027*sprint)
    trunk.position.set(shoulder+this.lean*.06,1.77+arch,-.31*hit+.074*load+.039*drive)
    const pitch=strideWeight*mix(.033*sin(cyc+.14),.073*sin(cyc+1.46),sprint)+.065*push-.052*landing
    trunk.rotation.set(-.014*stand+pitch-.047*fly-.119*hit-.046*load+.043*drive,
      this.lean*.078+.032*strideWeight*cos(cyc)+kick*.355,-this.lean*.124+.533*shoulder)
    const inv=q.clone().invert()
    const arc=smooth(.009,.317,abs(spin))*smooth(.1,.35,pace)
    const localV=state.vel.clone().applyQuaternion(inv)
    const radius=arc?dt*.5/Math.tan(dt*spin*.5):0
    const cx=-localV.z*radius-localV.x*dt*.5
    const cz=clamp(localV.x,-pace*.524,pace*.524)*radius-localV.z*dt*.5
    const axis=v(0,1,0).applyQuaternion(q)
    // Lower the hooks on the approach to a wall. On a level deck the
    // metacarpals roll forward so the sharp tips clear the weight pad.
    this.bite=damp(this.bite,wall&&!wall.backing?smooth(.129,.613,wall.travel):0,14.,dt)
    const localSocket=(pt)=>pt.clone().applyQuaternion(trunk.quaternion).add(trunk.position)
    for(const l of this.legs){
      const {s,f}=l
      const gallop=f>0?(s>0?.113:0):(s>0?-.392:.478)
      const stagger=(f*s>0?.5:0)-(f<0?.244*measured:0)
      const gait=repeat(this.phase+mix(stagger,gallop,sprint),1)
      const support=.427-.179*sprint+.078*measured+.051*climb-.09*pivoting
      const stance=gait<support
      const t=stance?gait/support:(gait-support)/(1-support)
      const stride=gaitLength*support*.5*strideWeight
      // The phase itself runs backwards in reverse, including the swing arc.
      // Match the velocity of the planting pad at both ends of its swing.
      const swivel=t*t*(3.-2.*t)
      const speedMatch=min(2.49,2.*(1.-support)/support)
      const reach=(stance?mix(-1,1,t):(1.-2.*swivel+(t-swivel)*speedMatch))*stride
      const lift=stance?0:pulse(t)**1.38*(.317+.234*sprint+.133*climb-.102*pivoting)*strideWeight
      const idle=(f===1?.144:-.137)*s*(1.-run)
      // Each pair has its own track. The rear pads pass outside the
      // front ankles on the gathered stride. At a pivot, both tracks
      // widen to avoid crossing the centreline.
      const strideBias=strideWeight*(1.-pivoting)*(1.-.46*climb)
      const z0=-f*(1.063+fight*.126+climb*.18+.119*strideBias)+idle
      const outside=smooth(.14,1.12,-s*spin)*smooth(3.95,8.27,pace)
      const width=(f>0?-.158:.247)-(outside*.053+.01*sprint)*f
      const x0=s*((f>0?.661:.623)+.329*climb+.154*fight+.138*pivoting+width*strideBias+.261*catchWall)
      let x=x0-sideStride*reach,z=z0+reach*upStride
      if(arc){
        // Integrate each foot around the instantaneous centre of the turn.
        // Pure pivots, curved walks and straight strides are continuous.
        const d=spin*reach/advance
        x=mix(x,x0+(x0-cx)*(cos(d)-1.)+(z0-cz)*sin(d),arc)
        z=mix(z,z0+(z0-cz)*(cos(d)-1.)-(x0-cx)*sin(d),arc)
      }
      const target=v(x,.174,z)
      // Hold a supporting paw in world space until the toe-off phase.
      const contact=stance&&grounded&&tuck<.15&&(!wall||wall.travel>wall.duration*.736)
      const lock=contact&&l.planted?l.contact.clone().sub(p).applyQuaternion(inv):null
      const grip=lock?strideWeight*(1.-smooth(.718,1.,advance<0?1.-t:t)):0
      if(lock){
        target.x=mix(target.x,clamp(lock.x,x-.238,x+.238),grip*.97)
        target.z=mix(target.z,clamp(lock.z,z-.305,z+.305),grip*.983)
      }
      const world=target.clone().applyQuaternion(q).add(p)
      const groundContact=!wall&&!state.crest&&(grounded||bracing>0)
      if(!groundContact){
        l.footNormal.lerp(T.Object3D.DEFAULT_UP,1.-Math.exp(-dt*13.31)).normalize()
        l.toeSpring=damp(l.toeSpring,0,15.27,dt)
      }
      if(wall&&wall.travel>.138&&(!wall.backing||wall.backing.progress<.51)){
        // Plant relative to the local normal, so each foot follows a different
        // contour on a broken rock face or the curve of a cylindrical receiver.
        const sole=world.clone().addScaledVector(axis,-.174)
        if(wall.terrain){
          let lo=-.337,hi=.493
          for(let j=0;j<6;j++){
            const h=(lo+hi)*.5
            if(sole.y+h*axis.y>land.ground(sole.x+h*axis.x,sole.z+h*axis.z))hi=h
            else lo=h
          }
          target.y+=hi+.023
        }else{
          const f=face(wall.solid,sole.x,sole.z,sole.y)
          const inset=wall.solid.cladding?.(sole,axis)
          // The hooked tips extend a little past the pressure pad.
          const gap=inset==null?(.053-f.d)/max(.64,f.n.dot(axis)):.141+inset
          // The heels are still on the approach while the forelegs
          // extend. Only constrain a paw once it faces the new surface.
          const lift=wall.approach==null?smooth(.12,.64,wall.travel/wall.duration):1.
          target.y+=clamp(gap,-.346,.451)*lift
          if(wall.berth!=null&&axis.y>.199){
            const gap=wall.berth+.014+.212*Math.hypot(axis.x,axis.z)-sole.y
            target.y=max(target.y,.174+clamp(gap/axis.y,-.347,.454))
          }
        }
        world.copy(target).applyQuaternion(q).add(p)
      }else if(groundContact){
        // Follow the shape of the approaching surface before impact. This
        // also allows the toes to level while the spine is still pitching.
        footing(land,state,l,axis,world,target,dt,(1.-tuck)*(grounded?1:bracing))
      }
      if(contact&&!l.planted){
        if(l.ready&&pace>1.13&&step)step(world,l,pace)
        l.contact.copy(world)
      }else if(lock){
        const buffer=wall?.154:.074
        target.y=mix(target.y,clamp(lock.y,target.y-buffer,target.y+buffer),grip*(wall?.8:.546))
      }
      l.planted=contact
      target.y+=lift
      target.y=clamp(target.y,wall?-.186:-.281,1.19)
      if(bound>.001){
        // The haunches follow the shoulders. As the arc flattens the
        // forefeet reach past the chest while the hocks gather forward.
        const lead=smooth(-6.94,8.8,state.vel.y)
        const high=1.-abs(2.*lead-1.)
        const reach=f>0?-1.463+.423*lead:1.184+.687*lead-.253*high
        const height=f>0?.184+.556*lead+.136*high:.481-.361*lead+.164*high
        const sway=.102*s*sin(cyc+.621*f)
        target.lerp(v(s*.594,height+sway*.571,reach+sway),bound)
      }
      target.lerp(v(s*.486,1.06-.106*f, f===1?-.626:1.766),tuck)
      if(l.ready){
        const planting=stance?1:smooth(.753,1.,advance<0?1.-t:t)
        target.y=damp(l.localFoot.y,target.y,38.+163.*planting,dt)
        const step=target.clone().sub(l.localFoot)
        const limit=(grounded?max(5.321,pace*(wall?3.56:2.01)):8.774)*dt
        if(step.lengthSq()>limit*limit)target.copy(l.localFoot).add(step.setLength(limit))
      }
      l.localFoot.copy(target)
      l.ready=true
      const pivot=localSocket(l.anchor)
      pivot.x+=s*(fight*.143+climb*.116+fly*.06)
      // A sliding scapula leads a reaching paw. The last few centimetres
      // of travel come from compression of the loaded shoulder bearing.
      const outward=target.clone().sub(pivot)
      pivot.z+=strideWeight*clamp(.208*outward.z,f>0?-.174:-.206,.206)
      pivot.y+=strideWeight*.019*sin(gait*TAU-.41)
      const travel=pivot.distanceTo(target)-(l.a+l.b+l.c-.081)
      const extension=clamp(.5*(travel+Math.sqrt(travel*travel+.0023)),0,.189+.109*smooth(.022,-.269,target.y))
      pivot.addScaledVector(outward.normalize(),extension)
      const toe=(stance?0:-lift*(.686+.62*cos(PI*t)))-bound*(f>0?.487:.731)
      solveLeg(l,pivot,target,fly,climb,fight,toe,sin(gait*TAU)*strideWeight,dt,tuck,this.bite)
    }
    let {neck,skull,ears,jaw,horns}=this.head
    const call=pressure(state.callAge??2)*fight*(1.-hit)
    neck.rotation.x=.049+.031*sin(time*1.548-.45)-run*.154-fly*.255-fight*.181+hit*.226+landing*.079+.179*call-.427*pitch-.082*load
    neck.rotation.y=-this.lean*.338+sin(time*.94)*.062*(1.-run)
    skull.rotation.x=-.078+run*.117+.046*sin(time*1.328)+fly*.2-.102*fight+hit*.128+.078*call-.46*pitch
    skull.rotation.y=-this.lean*.201-.062*sin(time*.92)*(1.-run)
    skull.rotation.z=.046*cos(time*.924)
    jaw.rotation.x=-.012+.03*stand-.45*hit-.186*fight-.05*run-.36*call
    for(let {b,s} of ears)b.rotation.set(.034*sin(time*2.3+s)+fly*.529+fight*.363,s*.139,s*.082+.061*sin(time*1.66+s))
    for(let {b,s} of horns)b.rotation.set(.14-.39*fight+.246*fly,s*(.07+.238*fight),-s*climb*.222)
    poseMane(this.head.mane,fly,climb,fight,hit,this.lean)
    focus(this.head.eyes,time,this.lean,fly,climb,fight,hit)
    for(let {b,s,i} of this.panels){
      b.rotation.x=.195+.122*run-.385*fight-.237*climb+.039*sin(time*2.12-i)
      b.rotation.y=s*(.099+.418*fight+.181*climb)
      b.rotation.z=s*(.056+.327*fight)
    }
    const {nodes,fans}=this.tail
    // Each link inherits a delayed steering impulse. A look-ahead probe lifts
    // the chain over ridges before a tip crosses the contact plane.
    const at=localSocket(nodes[0].b.position).applyQuaternion(q).add(r.root.position)
    const frame=q.clone().multiply(trunk.quaternion)
    const dir=v(),probe=v()
    const terrainWall=wall?.terrain
    // Feed the body turn into the base of the tail before the links
    // reach a wall's foot. The last vanes clear the deck during a stop.
    const down=-dir.set(0,0,1).applyQuaternion(q).y
    const deck=wall?.berth??state.footing
    const room=p.y-deck
    const fold=2./PI*Math.asin(clamp(down))
    const corner=(wall?.solid||state.release)?smooth(-.086,1.,fold)*(1.-smooth(3.181,6.26,room)):0
    this.curl=damp(this.curl||0,corner,corner>this.curl?26.43:12.26,dt)
    // Vertical drag decays continuously on landing. A one-frame change
    // of a few degrees here would compound over all thirteen links.
    const drag=grounded?0:clamp(state.vel.y*.0037,-.085,.061)*(1.-.751*bracing)
    const tailForce=this.drag=damp(this.drag,drag,9.45,dt)
    for(let i=0;i<nodes.length;i++){
      const node=nodes[i],b=node.b
      const u=i/(nodes.length-1)
      const idleWave=sin(time*1.49-u*3.45)
      const ground=(-.416*expNode(i,0,2.27)+.236*expNode(i,8,3.1))
      node.sway=damp(node.sway||0,i?nodes[i-1].sway:this.lean,24.81,dt)
      b.rotation.x=-(ground+.05*idleWave+sin(cyc-i*.591)*run*.027)*(1.-fly*.76)-fight*.073+tailForce*(1.-u)
      if(this.curl>.0001){
        const bend=-.541*expNode(i,0,3.796)+.183*expNode(i,6.8,2.75)-.278*expNode(i,12,2.12)
        b.rotation.x=mix(b.rotation.x,bend+.011*idleWave,this.curl)
      }
      b.rotation.y=(.044+.076*cos(1.07*time-u*3.85))*(1.-run*.71)-node.sway*(.121-u*.055)+sprint*sin(cyc-i*.36)*.034
      b.rotation.z=.069*sin(u*2.1+time)
      dir.set(0,0,1).applyQuaternion(b.quaternion).applyQuaternion(frame)
      probe.copy(at).addScaledVector(dir,node.length+.586)
      let free=4.1
      if(wall?.solid){
        free=face(wall.solid,probe.x,probe.z,probe.y).d
        if(wall.backing){
          const floor=land.floor(probe.x,probe.z,p.y+.631)
          free=min(free,probe.y-floor+.173*(1.-wall.backing.progress))
        }
      }
      else if(terrainWall)free=(probe.y-land.ground(probe.x,probe.z))*max(.061,cos(wall.incline))
      else if(!state.crest&&p.y-state.footing<5.78)free=probe.y-land.floor(probe.x,probe.z,p.y+1.281)
      const flex=clamp((.377-free)*.636,0,.283)
      node.lift=damp(node.lift||0,flex,flex>node.lift?47.:19.,dt)
      b.rotation.x-=node.lift
      frame.multiply(b.quaternion)
      dir.set(0,0,1).applyQuaternion(frame)
      at.addScaledVector(dir,node.length)
    }
    for(let {s,b} of fans)b.rotation.y=s*(.126+fight*.691+fly*.384)
    poseWings(this.wings,time,fly,climb,fight,this.lean,hit,state.beat||0,run,state.sweep,state.cushion,state.dive)
    const wind=state.vel.clone().negate()
    const pour=state.downpour||0
    wind.y-=pour*19.93
    wind.applyQuaternion(inv).applyQuaternion(trunk.quaternion.clone().invert())
    poseRider(this.rider,time,run,this.lean,fly,climb,fight,cyc,hit,landing+pour*.52+load*.617,state.boost||0,this.scarfPhase,dt,wind,ride,pitch,drive)
    r.flush()
  }
}
const expNode=(k,a,b)=>Math.exp(-Math.pow((k-a)/b,2))
const freeYaw=(q,fallback)=>{
  const x=-2.*(q.x*q.z+q.w*q.y),y=1.-2.*(q.x*q.x+q.y*q.y)
  return x*x+y*y<.1?fallback:Math.atan2(x,y)
}
