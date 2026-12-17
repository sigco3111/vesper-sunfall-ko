import {Box3,Matrix4} from 'three'
import {v,quat,TAU,cos,sin,smooth,min,max,UP,rng,sqrt,hypot} from './math.js'
import {VENTS} from './land.js'
import {Rig} from './forge.js'
import {Fabricator} from './fabricate.js'
import {aged,iron,slate,steel,brass,copper,gold} from './alloy.js'
import {optics,eye,patina,red,black} from './optic.js'
export function watchers(e,game,impact){
  const models=[]
  let shared
  for(const enemy of game.enemies){
    const rig=new Rig((!enemy.elite&&shared)||new Fabricator(113000,174000))
    const {main,iris,look,blades}=optics(rig,enemy.elite)
    const halo=rig.bone(main,[0,0,.293],g=>{
      for(let i=0;i<3;i++){
        let a=i*TAU/3
        g.ring(0,0,.044,1.016,.938,.178,patina,16,[a,a+1.793])
        g.ring(0,0,.044,.949,.899,.158,brass,16,[a,a+1.883])
        g.ring(0,0,-.046,.992,.954,.033,eye,16,[a,a+1.669])
      }
    })
    const arms=[]
    // The High Warden's split solar crown fans open to drive its floor pulse.
    const crown=[]
    if(enemy.elite){
      for(let j=0;j<9;j++){
        const base=rig.bone(halo,[0,0,0])
        base.rotation.z=j*TAU/9
        const petal=rig.bone(base,[0,.872,.272],g=>{
          g.rod([-.182,.011,0],[.182,.011,0],.108,gold,10)
          g.loft([[-.171,0,.163,.124,.164],[-.022,0,.443,.259,.481],
            [.071,0,.694,.231,.583],[.237,0,1.349,.042,.139]],red)
          g.loft([[-.22,0,.232,.067,.126],[-.096,0,.687,.174,.421],
            [.029,0,1.139,.082,.229],[.189,0,1.565,.008,.01]],gold)
          g.rod([0,.427,-.208],[0,1.32,.011],.042,eye,6,.012)
          for(let s of [-1,1])g.rod([s*.217,.291,-.078],[s*.21,.815,.012],.027,brass,6)
        })
        crown.push(petal)
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const arm=rig.bone(main,[side*.572,.35-.356*j,.112],g=>{
          g.rod([0,0,0],[side*.68,.1,.124],.131,iron,10,.079)
          g.rod([0,.086,0],[side*.681,.151,.121],.049,copper,8,.061)
          g.loft([[-.313,side*.404,0,.102,.163],[-.032,side*.63,.071,.221,.249],[.381,side*.895,.084,.214,.173],[.882,side*1.269,.24,.082,.124],[1.103,side*1.449,.341,.012,.009]],j===0?red:patina)
          g.loft([[-.276,side*.509,-.045,.094,.119],[.044,side*.746,.027,.153,.204],[.422,side*1.019,.027,.176,.112],[.976,side*1.395,.227,.011,.024]],j===2?brass:aged)
          g.rod([side*.593,-.096,-.093],[side*1.28,.036,.761],.03,eye,6)
          g.rod([side*.65,.036,-.053],[side*.65,.036,-.264],.113,copper,10)
          g.rod([side*.65,.036,-.262],[side*.65,.036,-.303],.076,black,8)
          g.rod([side*.65,.036,-.301],[side*.65,.036,-.32],.042,eye,8)
        })
        arms.push({arm,side,j})
      }
    }
    rig.seal(e.scene,tex=>e.material('RIG HARD TWOSIDE WARDEN',tex),'Warden')
    rig.mesh.material.uniforms.uBurnout={value:0}
    rig.mesh.material.uniforms.uCharge={value:0}
    e.cast(rig.mesh,1)
    if(!enemy.elite)shared=rig
    models.push({enemy,rig,iris,look,blades,main,halo,arms,crown})
  }
  return (time,s,enemies)=>{
    let idx=2
    for(let i=0;i<models.length;i++){
      const model=models[i],{rig,main,halo,iris,look,blades,arms,crown}=model,f=enemies[i]
      const wreck=f.wreck,dist=f.p.distanceToSquared(s.p)
      if(model.debris&&model.debris.key!==wreck)model.debris=null
      rig.mesh.visible=f.life>0?dist<230*230:!!wreck&&dist<110*110
      if(!rig.mesh.visible)continue
      const t0=wreck?time-f.deadFor:time
      rig.mesh.material.uniforms.uBurnout.value=wreck?smooth(.124,.717,f.deadFor):0
      if(model.debris){
        model.debris.fall(f.deadFor)
        continue
      }
      rig.root.position.copy(f.p)
      rig.root.scale.setScalar(f.size)
      rig.root.rotation.y=-f.yaw
      const t=t0*2.+f.phase,flash=wreck?wreck.flash:f.flash
      const rush=f.lunge
      main.rotation.set(f.kick*.581+flash*.238-.11*rush+.064*sin(t),.06*sin(.5*t),.094*sin(t*1.32)+flash*.381)
      const charge=smooth(.01,.93,f.splay)
      const aperture=.441*f.alert+.559*charge
      rig.mesh.material.uniforms.uCharge.value=.239*f.alert+.761*charge
      iris.rotation.z=f.irisAngle*.387+charge*.392
      const gaze=f.aim
      const slope=Math.atan2(gaze.y-f.p.y,max(1.,hypot(gaze.z-f.p.z,gaze.x-f.p.x)))
      look.rotation.x=.081*sin(.784*t)+min(.133,max(-.133,slope))*.72*charge
      look.rotation.y=.072*sin(1.79*t+.276*sin(.46*t))*(1.-charge)
      look.position.z=-.553-.057*aperture
      for(const blade of blades){
        blade.position.x=.266+.121*aperture+.018*sin(t)
        blade.position.z=-.413
        blade.rotation.z=.043+.029*aperture
      }
      halo.rotation.z=-t0*.684-f.splay*1.226
      halo.scale.setScalar(1.+f.alert*.22+f.splay*.287)
      if(crown.length){
        halo.scale.multiplyScalar(.811)
        halo.rotation.z+=.287*t0+f.flare*1.432
        for(let j=0;j<9;j++){
          crown[j].rotation.set(1.239-f.alert*.291-f.splay*.719-f.flare*.484+.178*sin(t*.666+j*.698),0,.139)
        }
      }
      for(const {arm,side,j} of arms){
        const k=1-j
        arm.rotation.z=side*(k*(.511+.218*f.splay)+.091*sin(t*2+iPhase(j)))
        arm.rotation.y=side*(-.47+.23*f.alert+.522*f.splay+1.02*rush)
        arm.rotation.x=-.383*k+.172*cos(t*.917+j*1.531)
      }
      if(!wreck&&idx<8&&dist<65*65){
        e.u.uLights.value[idx].set(f.p.x,f.p.y,f.p.z,1./67.)
        e.u.uLightColor.value[idx].set(6.,.476,.059).multiplyScalar(.786+f.open*1.91+f.flash*1.662)
        idx++
      }
      rig.flush()
      if(wreck){
        model.debris=release(model,f,impact)
        model.debris.fall(f.deadFor)
      }
    }
    return idx
  }
}
const iPhase=k=>k*1.12

// Release each rigid joint in its last pose. Integrate the free arc analytically,
// then two diminishing bounces. The local thin axis defines the final support
// plane. Retain the spent pieces on the terrace for the rest of this visit.
function release({rig,main},f,impact){
  const {position,aJoint}=rig.mesh.geometry.attributes,site=VENTS[f.site]
  const rand=rng(47324+f.id*27),boxes=rig.bones.map(()=>new Box3()),tmp=v()
  for(let i=0;i<position.count;i++)boxes[aJoint.getX(i)].expandByPoint(tmp.fromBufferAttribute(position,i))
  const parts=[],g=25
  for(let i=0;i<boxes.length;i++){
    const b=boxes[i]
    if(b.isEmpty())continue
    const heavy=rig.bones[i]===main
    const m=rig.bones[i].matrixWorld,p=v(),q=quat(),s=v()
    m.decompose(p,q,s)
    const pivot=b.getCenter(v()),half=b.getSize(v()).multiply(s).multiplyScalar(.5)
    p.copy(pivot).applyMatrix4(m)
    pivot.multiply(s)
    const a=rand()*TAU
    const out=p.clone().sub(f.p).multiplyScalar(1.3).add(v(cos(a),0,sin(a)))
    out.y=0
    out.normalize().multiplyScalar(heavy?1.025:rand.range(3.7,8.8)).addScaledVector(f.velocity,.54)
    out.y=heavy?2.456:rand.range(2.98,8.94)
    const axis=v(rand()-.5,rand()-.5,rand()-.5).normalize()
    const spin=rand.range(5.,14.)*(heavy?.72:1)
    const turn=t=>quat().setFromAxisAngle(axis,t*spin).multiply(q)
    const support=min(half.x,half.y,half.z)
    const h=site.y+.034+support
    const speed=sqrt(out.y*out.y+2*g*max(0,p.y-h))
    const land=(out.y+speed)/g
    const depth=v(support===half.x?1:0,support===half.y?1:0,support===half.z?1:0).normalize()
    const dest=turn(land),up=depth.applyQuaternion(dest)
    if(up.y<0)up.negate()
    dest.premultiply(quat().setFromUnitVectors(up,UP))
    const off=hypot(p.x+out.x*land-site.x,p.z+out.z*land-site.z)>site.r
    const bounce=speed*.287,skip=bounce*2/g
    parts.push({i,p,pivot,s,q,out,axis,spin,dest,land,h,bounce,skip,off,heavy})
  }
  const m=new Matrix4(),rot=quat(),center=v()
  let settled=false,previous=0
  return {key:f.wreck,fall(t){
    if(settled)return
    t=min(4,t)
    let rest=true
    for(const a of parts){
      const {i,p,pivot,s,q,out,axis,spin,dest,land,h,bounce,skip,off}=a
      const age=t-land
      if(off?t<4:age<skip*1.3)rest=false
      if(age<=0||off){
        center.copy(p).addScaledVector(out,t)
        center.y-=.5*g*t*t
        rot.setFromAxisAngle(axis,t*spin).multiply(q)
        if(!off)rot.slerp(dest,smooth(land*.59,land,t))
      }else{
        const dt=min(age,skip*1.3)
        const x=dt<=skip?dt:dt-skip
        center.copy(p).addScaledVector(out,land+.49*dt*(1.-.5*dt/(skip*1.3)))
        center.y=h+x*(bounce*(dt<=skip?1:.3)-.5*g*x)
        rot.copy(dest)
        if(previous<=land&&age<.07)impact(center,a.heavy)
      }
      center.sub(tmp.copy(pivot).applyQuaternion(rot))
      m.compose(center,rot,s).toArray(rig.texture.image.data,i*16)
    }
    settled=rest;previous=t
    rig.texture.needsUpdate=true
  }}
}
