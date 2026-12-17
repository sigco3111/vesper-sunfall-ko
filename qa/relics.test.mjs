import assert from 'node:assert/strict'
import {test} from 'node:test'
import {simulate} from './simulate.mjs'
import {approaches} from './latch.mjs'
import {UP,v} from '../src/math.js'

test('walk-in catches ease off approach speed without a sudden stop',()=>{
  const trials=approaches().filter(a=>a.name.startsWith('walk')||a.name==='water')
  assert.equal(trials.length,4)
  for(const t of trials){
    assert(t.seconds>1.036&&t.seconds<1.26,t.name)
    assert(t.body<6.01&&t.deg<1.596,t.name+' '+t.body+'m/s '+t.deg+'° per tick')
    assert(t.accel<.513,t.name+' change of speed '+t.accel)
  }
})

test('the upper scales on the Tender lead to the dial without a second grab or a drop',()=>{
  const bearing=1.84,center=v(51.314,58.725,-100.57)
  for(const x of [-3.21,-2.86,0,2.71,3.21])for(const boost of [false,true]){
    const {state:s,events,step,dispatch,game}=simulate()
    s.p.set(x,-2.11,42).applyAxisAngle(UP,bearing).add(center)
    s.intro=0;s.yaw=-bearing;s.grounded=false
    s.q.setFromAxisAngle(UP,bearing)
    step(1.61)
    events.length=0
    const keys={drive:1,boost}
    step(boost?2.24:4.19,keys)
    dispatch('form1')
    for(let i=0;i<1391;i++){
      const old=s.p.clone()
      step(.01,keys)
      assert(s.grounded,'feet left a guide track')
      assert(s.p.distanceTo(old)<.132,'uncommanded jump')
      const p=s.p.clone().sub(center).applyAxisAngle(UP,-bearing)
      if(p.z<1.6)break
    }
    assert.equal(game.nearLog,0)
    assert.equal(s.p.y,66.69)
    assert.deepEqual(events.filter(k=>k==='latch'||k==='crest'||k==='land'),['latch','crest'])
  }
})

test('Tidebearer plating is continuous from bow and flukes to the upper promenade',()=>{
  const bearing=-1.854,center=v(-78.25,2.346,-249.331)
  for(const x of [-2,-1.1,0,1.1,2])for(const dir of [-1,1])for(const boost of [false,true]){
    const {state:s,events,step,dispatch,game}=simulate()
    s.p.set(x,11,dir===1?38:-30).applyAxisAngle(UP,bearing).add(center)
    s.intro=0;s.yaw=-bearing+(dir===1?0:Math.PI);s.grounded=false
    s.q.setFromAxisAngle(UP,-s.yaw)
    step(1.46)
    events.length=0
    const input={drive:1,boost}
    dispatch('form1')
    for(let i=0;i<1694;i++){
      const before=s.p.clone()
      step(.01,input)
      assert(s.grounded,'lost the deck during a continuous approach')
      assert(s.p.distanceTo(before)<.107,'step discontinuity '+before.toArray())
      if(s.p.clone().sub(center).applyAxisAngle(UP,-bearing).z*dir<1.997)break
    }
    assert.equal(game.nearLog,1)
    assert.equal(s.p.y,15.57)
    assert.deepEqual(events.filter(k=>k==='latch'||k==='crest'||k==='land'),['latch','crest'])
  }
})

test('both waterline approaches reach the skin, balcony and chart in order',()=>{
  const center=v(-78.25,2.346,-249.331)
  for(const z of [-10,-8,-6,-4,-2,0,2,4,6,8,10])for(const side of [-1,1]){
    const {state:s,events,step,dispatch,motion}=simulate()
    s.p.set(side*20,-2.586,z).applyAxisAngle(UP,-1.854).add(center)
    s.intro=0;s.yaw=1.854-side*Math.PI*.5
    s.q.setFromAxisAngle(UP,-s.yaw)
    step(1.1)
    dispatch('form1')
    const body=motion.land.solids.find(a=>a.profile)
    for(let tick=0;tick<1199;tick++){
      const old=s.p.clone()
      step(.01,{drive:1,boost:true})
      const {d,rim}=body.profile(s.p.x,s.p.z)
      if(s.p.y<rim-1.124)assert(d>-.166,'entered lower hull')
      assert(s.p.distanceTo(old)<.116,'sudden push')
      if(events.includes('crest')&&s.detach<.07)break
    }
    assert.equal(s.p.y,15.57)
    assert.equal(events.filter(e=>e==='latch').length,3)
    assert.equal(events.filter(e=>e==='crest').length,1)
  }
})
