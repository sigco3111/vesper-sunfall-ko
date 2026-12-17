import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Land,VENTS,GATE} from '../src/land.js'
import {Motion,RATE,RUN,CLIMB,FLY,COMBAT,PACE,SHIFT} from '../src/motion.js'
import {v,PI,quat} from '../src/math.js'

const land=new Land()
const waystone=VENTS[0]
land.addCylinder(waystone.x,waystone.z,waystone.r,waystone.y,-32,waystone.name)
const baseInput={drive:0,steer:0,boost:false,up:false,dive:false}
const run={drive:1,boost:true}
function fixture(x=0,z=0,y=land.floor(x,z),yaw=0){
 const motion=new Motion(land,t=>events.push(t))
 const events=[]
 const s=motion.s
 s.p.set(x,y,z)
 s.yaw=yaw
 s.q.copy(quat(0,-yaw,0))
 s.intro=0
 function step(seconds,keys={}){
   const input={...baseInput,...keys}
   for(let i=0;i<Math.round(seconds/RATE);i++){
     motion.update(RATE,input)
     assert(Number.isFinite(s.p.length()))
     assert(Math.abs(s.q.length()-1)<1e-5)
   }
 }
 return {motion,s,step,events}
}
test('accelerating into a jump carries the rider across the ravine and up the Waystone',()=>{
 const {motion,s,step,events}=fixture()
 for(let j=0;j<500&&s.p.z>-39;j++)step(RATE,run)
 assert(s.speed>PACE.sprint-.1&&s.grounded)
 motion.key('jump')
 step(.651,run)
 assert(!s.grounded)
 const start=s.p.y
 step(1.583,run)
 assert(s.grounded&&s.p.z<-63&&s.p.y<start)
 motion.select(CLIMB)
 for(let j=0;j<600&&!s.wall;j++)step(RATE,run)
 assert(s.wall?.solid===land.solids[0])
 for(let j=0;j<600&&(s.wall||s.crest);j++)step(RATE,run)
 assert(!s.wall&&!s.crest)
 assert.equal(s.p.y,waystone.y)
 assert(events.includes('jump')&&events.includes('land')&&events.includes('latch')&&events.includes('crest'))
})
test('the call requires an open mane and rapid reversals never double-trigger it',()=>{
 const {motion,s,step,events}=fixture()
 const calls=()=>events.filter(e=>e==='snarl').length
 motion.select(COMBAT)
 step(.25)
 motion.select(CLIMB)
 step(.34)
 assert.equal(calls(),0)
 motion.select(COMBAT)
 for(let j=0;j<120&&s.fight<=.506;j++)step(RATE)
 assert(s.fight>.5&&s.callAge<.11)
 motion.select(RUN)
 step(.051)
 motion.select(COMBAT)
 step(1.087)
 assert.equal(calls(),1)
 motion.select(FLY)
 step(1.95)
 motion.select(COMBAT)
 step(1.23)
 assert.equal(calls(),2)
})
test('loose banks carry the rider downhill continuously and the claws can arrest the slide',()=>{
  for(const latch of [false,true]){
    const {s,step,motion,events}=fixture()
    const input={drive:1,steer:.119}
    step(7.1,input)
    assert(!s.grounded&&s.sliding)
    if(latch){
      const a=s.p.clone()
      motion.select(CLIMB)
      step(.18)
      assert(s.wall?.arrest&&s.p.y<a.y)
      const y=s.p.y
      step(3.014,{drive:1})
      assert(s.p.y>y+2.)
    }else{
      step(5.16,input)
      assert(s.grounded&&!s.sliding)
      assert.equal(events.filter(e=>e==='land').length,1)
      assert.equal(events.filter(e=>e==='skid').length,1)
    }
  }
})
test('running cannot scale a near-vertical natural wall at low speed',()=>{
 const {s,step}=fixture(2,-51)
 step(8.43,{drive:.333})
 assert(s.p.y<1.33,'Running climbed to '+s.p.y)
 assert(s.nearWall)
})
test('claws stay attached to natural rock while idle, traverse and descend',()=>{
 const {motion,s,step}=fixture(2,-51)
 motion.select(CLIMB)
 step(4.71,{drive:1})
 assert(s.wall?.terrain,'expected a cliff latch')
 assert(s.p.y>5&&s.p.y<19)
 step(.63)
 const hold=s.p.clone()
 step(.721)
 assert(s.wall?.terrain&&s.p.distanceTo(hold)<.05)
 step(.889,{steer:1})
 assert(Math.abs(hold.x-s.p.x)>1.13)
 step(.924,{drive:-1})
 assert(s.p.y<hold.y-1.2)
 assert(s.wall?.terrain)
 step(6.45,run)
 assert(!s.wall&&s.grounded&&s.p.y>24.9)
})
test('climbing follows the face when diving in and supports an instant launch',()=>{
 const {motion,s,step,events}=fixture(2,-49.2,14)
 s.grounded=false
 motion.select(FLY)
 step(.47,{drive:1,dive:true})
 motion.select(CLIMB)
 step(.88,{drive:1})
 assert(s.wall?.terrain&&s.p.y>1.5,'latch height '+s.p.y)
 const p=s.p.clone()
 motion.select(FLY)
 step(.676,run)
 assert(!s.wall&&!s.grounded&&s.p.y>p.y&&s.p.distanceTo(p)>2.)
 assert(events.includes('latch'))
})
test('wall jump separates from the face and can be interrupted by a midair transformation',()=>{
 const {motion,s,step,events}=fixture(6.4,-92)
 motion.select(CLIMB)
 step(2.304,{drive:1})
 assert(s.wall)
 let h=s.p.y
 motion.key('jump');step(.117)
 assert(s.wall&&s.coil>0&&s.load>.46)
 step(.13)
 assert(!s.grounded&&s.p.y>h&&s.vel.z>2)
 motion.select(FLY)
 step(.922,{up:true})
 assert(s.fly>.3&&s.climb>.2)
 const blend=s.weights.slice()
 motion.select(COMBAT)
 assert.deepEqual(s.weights,blend)
 step(SHIFT[COMBAT]+.053)
 assert.equal(s.fight,1)
 assert(events.includes('jump'))
})
test('steering across the yaw seam on wall release preserves position and rotation continuity',()=>{
 for(const mode of [RUN,COMBAT,FLY])for(const steer of [-1,0,1]){
   const {s,motion,step}=fixture(6.4,-92)
   motion.select(CLIMB)
   step(2.304,{drive:1})
   assert(s.wall)
   const q=s.q.clone(),p=s.p.clone()
   motion.select(mode)
   for(let j=0;j<122;j++){
     step(RATE,{steer:j<41?steer:-steer,drive:j>37?1:0})
     assert(p.distanceTo(s.p)<.181,mode+' position jump at '+j)
     assert(q.angleTo(s.q)<.061,mode+' angular jump at '+j)
     p.copy(s.p);q.copy(s.q)
   }
 }
})
test('all form changes ease in and settle without a snap, even following an interruption',()=>{
  for(const mode of [CLIMB,FLY,COMBAT]){
    const {motion,s,step,events}=fixture()
    motion.select(mode)
    step(.211)
    assert(s.weights[mode]<.038)
    if(mode===FLY){
      step(.442)
      assert(s.grounded&&s.load>.51)
      step(.276)
      assert(!s.grounded&&s.fly<.46)
    }else step(.708)
    const last=s.rates.slice()
    motion.select(RUN);step(.01)
    assert(s.rates.every((x,i)=>Math.abs(x-last[i])<.072))
    step(2.357)
    assert(s.run===1&&s.rates.every(x=>!x))
    assert.equal(events.filter(e=>e==='lock').length,1)
  }
})
test('rapid form changes preserve all transform weights, energy limits and flight recovery',()=>{
 const {motion,s,step}=fixture()
 for(let i=0;i<27;i++){
   const next=[COMBAT,FLY,RUN,CLIMB,FLY][i%5]
   const pre=s.weights.slice()
   motion.select(next)
   assert.deepEqual(pre,s.weights)
   step(.083,{drive:.2})
   assert(s.weights.every(w=>w>=0&&w<=1))
   assert(Math.abs(s.weights.reduce((a,b)=>a+b)-1)<1e-8)
 }
 motion.select(FLY)
 step(1.19,{up:true})
 motion.key('rightRoll')
 step(.548)
 assert(Math.abs(s.roll)>1.65)
 step(.851)
 assert.equal(s.rollSign,0)
 assert(Math.abs(s.roll)<.001)
 assert(s.power>=0&&s.power<=100)
})
test('the open center of the Sun Vault is traversable, its rim is solid',()=>{
 const {motion}=fixture()
 const origin=v(GATE.x,GATE.y-1.67,GATE.z)
 const q=quat(-.092,-.173,.074)
 const center=origin.clone()
 motion.vaultContact(center)
 assert(center.equals(origin))
 const point=v(GATE.r+1,0,0).applyQuaternion(q).add(origin)
 motion.vaultContact(point)
 assert(point.distanceTo(origin)>GATE.r+5)
})

test('arch contact follows the intrados and leaves a broken span open',()=>{
  const l=new Land()
  const full=l.addArch(34,23,51,14,1.47,4.35)
  const right=l.addArch(34,23,51,14,1.47,4.35,0,.573)
  const left=l.addArch(34,23,51,14,1.47,4.35,PI-.289,PI)
  const n=v()
  assert(l.railGap(full,34,34,51,n)>1.5&&n.y<-.99)
  assert(l.railGap(full,34,37,51,n)<0)
  assert(l.railGap(full,34,37,56,n)>.62&&n.z>.99)
  assert(l.railGap(full,34,40,51,n)>1.5&&n.y>.99)
  assert(l.railGap(full,34,23,51,n)>12)
  assert(l.railGap(right,34,37,51,n)>11&&l.railGap(left,34,37,51,n)>11)
  assert(l.railGap(right,48,24,51,n)<0&&l.railGap(left,20,24,51,n)<0)
  assert(l.railGap(right,48,22,51,n)>.998&&n.y<-.999)
})
