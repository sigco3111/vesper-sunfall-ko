import {simulate} from './simulate.mjs'
import {v,UP,quat} from '../src/math.js'

export function approaches(beast=null){
  const out=[]
  function trial(name,position,yaw,keys,delay=0){
    const {motion,step,state:s,events,dispatch}=simulate(),land=motion.land
    s.p.copy(position)
    s.yaw=yaw;s.q.copy(quat(0,-yaw,0));s.intro=0
    s.grounded=false
    step(1.792)
    events.length=0
    if(beast){
      beast.resetFeet()
      for(let i=0;i<26;i++)beast.update(s,.01,motion.t+i*.01-.26,land)
    }
    const current=s.p.clone(),q=s.q.clone(),d=v(),prev=v(),rider=v(),front=v()
    const r={name,start:0,seconds:0,body:0,pilot:0,deg:0,accel:0,paw:0,wall:'none'}
    let catchFrame=-1
    for(let j=0;j<1500;j++){
      if(j===delay)dispatch('form1')
      current.copy(s.p)
      q.copy(s.q)
      step(.01,keys)
      if(beast)beast.update(s,.01,motion.t,land)
      if(s.wall&&catchFrame<0){
        catchFrame=j
        r.wall=s.wall.solid?.name||'cliff'
        r.start=+s.wall.start.toFixed(3)
        r.seconds=s.wall.duration
      }
      const crown=beast?v().setFromMatrixPosition(beast.trunk.matrixWorld):v(0,2.44,-.284).applyQuaternion(s.q).add(s.p)
      const paw=beast?v().setFromMatrixPosition(beast.legs[0].paw.matrixWorld):v(0,0,-1.32).applyQuaternion(s.q).add(s.p)
      d.copy(s.p).sub(current).multiplyScalar(100)
      if(catchFrame>=0){
        const deg=q.angleTo(s.q)*180/Math.PI
        const run=crown.distanceTo(rider)*100
        r.deg=Math.max(r.deg,deg)
        r.body=Math.max(r.body,d.length())
        r.pilot=Math.max(r.pilot,run)
        r.accel=Math.max(r.accel,prev.distanceTo(d))
        r.paw=Math.max(r.paw,paw.distanceTo(front)*100)
        if(name===process.env.LATCH&&(j%5===0||d.length()>9.)){
          console.log(j-catchFrame,...[d.length(),run,prev.distanceTo(d),deg,s.p.y,s.wall?.travel??0].map(n=>+n.toFixed(3)))
        }
        if(j-catchFrame>=r.seconds*100+27)break
      }
      prev.copy(d)
      rider.copy(crown)
      front.copy(paw)
    }
    for(const k of ['deg','body','pilot','accel','paw','seconds'])r[k]=+r[k].toFixed(3)
    out.push(r)
  }
  const walk={drive:1},run={drive:1,boost:true}
  for(let x of [0,6.4,-7.5]){
    trial('walkway'+x,v(x,22,-92),0,walk)
    trial('runway'+x,v(x,22,-92),0,run,63)
  }
  trial('water',v(174,-.24,-142),Math.PI,walk)
  trial('rock',v(2,15,-51),0,run)
  const origin=v(51.314,58.725,-100.57)
  for(let x of [-3.21,0,2.87]){
    const p=v(x,-2.22,42).applyAxisAngle(UP,1.84).add(origin)
    trial('track'+x,p,-1.84,walk,419)
    trial('rush'+x,p,-1.84,run,224)
  }
  return out
}

if(import.meta.main){
  let beast=null
  if(process.argv.includes('--model')){
    const {Vesper}=await import('../src/beast.js')
    const T=await import('three')
    beast=new Vesper({scene:new T.Scene(),material:()=>new T.MeshBasicMaterial(),cast:()=>{}})
  }
  console.table(approaches(beast))
}
