import * as T from 'three'
import {Vesper} from '../src/beast.js'
import {Motion,RATE,MODES} from '../src/motion.js'
import {v} from '../src/math.js'

// Only compare local movement. A wingtip can move tens of metres during
// level flight even when the actuators are locked.
export function trackShifts(){
  const e={scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}}
  const model=new Vesper(e)
  const land={floor:()=>0,ground:()=>0,nearby:()=>[],normal:()=>v(0,1,0)}
  const m=new Motion(land),s=m.s
  const idle={drive:0,steer:0},entries=[]
  const track=(b,k,a)=>entries.push({b,k,a:a?v(...a):null,last:v(),q:b.quaternion.clone(),velocity:v()})
  for(const {arms,hook,pins} of model.wings){
    for(const b of arms)track(b,'arm')
    track(hook,'hook',[1,0,.33])
    for(const {base,tip,L} of pins){
      track(base,'pin')
      track(tip,'tip',[L,0,0])
    }
  }
  for(const {hip,upperArm,foreArm,ankleArm,paw} of model.legs){
    for(const b of [upperArm,foreArm,ankleArm,paw])track(b,'leg')
    track(paw,'heel',[0,0,0])
  }
  track(model.rig.root,'root')
  track(model.head.skull,'head')
  const result=[]
  function run(from,to,roll=0,redirect=0){
    m.t=0;m.reset()
    model.resetFeet()
    const label=MODES[from]+'-'+MODES[to]+(roll?' Roll '+roll:'')+(redirect?' Retry '+redirect:'')
    const p={label},seq=[]
    let frame=0
    const peak=(name,value)=>{
      if(value>(p[name]||0)){
        p[name]=value
        p[name+'Frame']=frame
      }
    }
    const sample=enabled=>{
      const inv=model.trunk.matrixWorld.clone().invert()
      const foot=model.rig.root.matrixWorld.clone().invert()
      let change=0
      for(const e of entries){
        if(e.a){
          const world=e.a.clone().applyMatrix4(e.b.matrixWorld).applyMatrix4(e.k==='heel'?foot:inv)
          const velocity=world.clone().sub(e.last).divideScalar(RATE)
          if(enabled){
            peak(e.k,velocity.length())
            peak(e.k+'Accel',velocity.distanceTo(e.velocity)/RATE)
          }
          e.velocity.copy(velocity);e.last.copy(world)
        }else{
          const d=e.b.quaternion.angleTo(e.q)/RATE
          if(enabled){
            peak(e.k,d)
            if(e.k==='arm'||e.k==='pin')change+=d
          }
          e.q.copy(e.b.quaternion)
        }
      }
      if(enabled)seq.push(change)
    }
    const step=n=>{
      for(let i=0;i<n;i++){
        m.update(RATE,idle)
        model.update(s,RATE,m.t,land)
        if(frame>=-1)sample(frame>0)
        frame++
      }
    }
    if(from)m.select(from)
    frame=-280-roll
    step(281)
    if(roll){m.key('leftRoll');step(roll)}
    m.select(to)
    if(redirect){step(redirect);m.select(from)}
    step(273)
    const total=seq.reduce((a,b)=>a+b,0)
    let accum=0
    const arc=seq.map(f=>(accum+=f/Math.max(.00001,total)))
    p.central=(arc.findIndex(t=>t>.9)-arc.findIndex(t=>t>.1))*RATE
    result.push(p)
  }
  for(let i=0;i<=3;i++)for(let j=0;j<=3;j++)if(j!==i)run(i,j)
  for(const t of [12,31,43,53,61,69,86,109])run(2,0,t)
  for(const t of [34,91,171,220])run(0,2,0,t)
  for(const t of [16,57,88,155])run(2,1,0,t)
  return result
}
if(import.meta.main){
  const fields=process.argv.slice(2)
  const keys=fields.length?fields:['arm','pin','tip','hook','leg','heel','tipAccel','root','central']
  console.log('Case'.padEnd(23),keys.map(k=>k.padStart(8)).join(' '))
  for(const p of trackShifts())console.log(p.label.padEnd(23),keys.map(k=>Number(p[k]||0).toFixed(2).padStart(8)).join(' '))
}
