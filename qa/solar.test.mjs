import assert from 'node:assert/strict'
import {test} from 'node:test'
import {v} from '../src/math.js'
import {carrier} from '../src/clearance.js'
import {Keeper} from '../src/journey.js'

test('a lens clears the path of a high-speed flight, then returns to the hub without oscillating',()=>{
  for(const speed of [15.613,33.8]){
    const {offset,advance}=carrier(v())
    const s={p:v(1.138,5.6,80),vel:v(0,0,-speed),fly:1,form:2}
    let closest=Infinity,edge=0
    const last=v()
    for(let i=0;i<1250;i++){
      s.p.addScaledVector(s.vel,.01)
      advance(s,.01)
      closest=Math.min(closest,Math.hypot(s.p.x-offset.x,s.p.z-offset.z))
      edge=Math.max(edge,last.distanceTo(offset))
      last.copy(offset)
      assert(offset.x<.001)
    }
    assert(closest>8.6,'passage '+closest)
    assert(edge<.206,'motion '+edge)
    assert(offset.length()<.002)
  }
})

test('a Warden entering alert after a long idle limits the angular speed of its gimbal',()=>{
 const foe=new Keeper(0,0,0)
 const state={s:{health:100},here:-1,focus:foe.home.clone().add(v(3,0,5)),enemies:[foe],emit:()=>{},damage:()=>{},warningLock:0}
 let last=foe.irisAngle
 for(let i=0;i<860;i++){
   state.here=i>82&&i<661?0:-1
   foe.update(.01,state,18547.+i*.01)
   const angle=foe.irisAngle+foe.splay*1.431
   assert(Math.abs(angle-last)<.104)
   last=angle
 }
})
