import assert from 'node:assert/strict'
import {test} from 'node:test'
import {probe} from './kinematics.mjs'
import {wingProbe} from './clearance.mjs'
import {trackShifts} from './tempo-rig.mjs'
import {space} from './limb-space.mjs'
import {stride} from './stride.mjs'
import {lowWall} from './low-wall.mjs'

test('the tail, scarf and wings clear an elevated deck during wall catches and releases',()=>{
 for(const k of lowWall()){
   assert(k.tail>.092&&k.scarf>1.963&&k.wing>.182&&k.heel>-.064,JSON.stringify(k))
   assert(k.speed<23.,JSON.stringify(k))
 }
})

test('heels hold their ground during steady reversing, running and sprinting',()=>{
 for(const input of [{drive:-1},{drive:1},{drive:1,boost:true}]){
   const p=stride(input)
   assert(p.count>20&&p.worst<.001,JSON.stringify(p))
 }
})

test('steady wall contacts stay fixed on ascent, traverse and diagonal descent',()=>{
 for(const [drive,steer] of [[1,0],[0,-1],[1,1],[-1,1],[-1,0]]){
   const p=stride({drive,steer},true)
   assert(p.wall&&p.count>20&&p.worst<.001,JSON.stringify(p))
 }
})

test('a stationary pivot and tight turns produce alternating, planted steps',()=>{
 for(const input of [{drive:0,steer:1},{drive:.2,steer:1},{drive:1,steer:1},{drive:1,steer:-1,boost:true}]){
   const p=stride(input)
   assert(p.count>=20&&p.worst<.005,JSON.stringify(p))
 }
})

test('opposing limbs clear each other through acceleration, sprint turns, pivots and wall traversals',()=>{
 for(const input of [{},{drive:-1},{drive:0,steer:1},{steer:1},{boost:true},
     {steer:1,boost:true},{steer:-1,boost:true},{steer:1,drive:.68,boost:true},
     {wall:true,form:1,steer:-1,drive:0},{wall:true,form:1,boost:true},{form:3,boost:true}]){
   const m=space(input)
   assert(Math.min(m.worst,m.first)>.03,JSON.stringify({input,...m}))
 }
})

test('wing surfaces stay above flat ground during form changes, sprints, dives, banks and rolls',()=>{
 for(const [name,m] of Object.entries(wingProbe())){
   assert(m.height>.035,name+' '+m.bone+' clearance '+m.height.toFixed(3)+' m at frame '+m.frame)
 }
})

test('reversing an unfolding wing keeps the hinges and feather tips in motion without snapping',()=>{
 for(const p of trackShifts()){
   const detail=JSON.stringify(p)
   assert(p.tip<9&&p.hook<8.6&&p.arm<3.4&&p.pin<3.35,detail)
   assert(p.tipAccel<115&&p.leg<8,detail)
   if(p.label.includes('Retry'))continue
   assert(p.central>(p.label.includes('Fly')?1.16:.93),detail)
 }
})

test('all directed transformations preserve link lengths, cylinder overlap and joint continuity',()=>{
 const {largest,twist,metrics,max,relative}=probe()
 assert(relative>=2200)
 for(const name of ['upper','lower','paw','arm','forearm']){
   assert(Math.abs(metrics[name].max-1)<.0001&&Math.abs(metrics[name].min-1)<.0001,name+' link length changed')
 }
 assert(metrics.extension.min>.3&&metrics.extension.max<.936,'sleeve beyond its working range')
 assert(metrics.slide.min>.005&&metrics.slide.max<.512&&metrics.rail.max<.004,'cheek slide left its guide')
 assert(metrics.gripError.max<.0001&&metrics.ribbonError.max<.0001,'wrist drift or scarf stretch')
 assert(largest<.152&&twist<14,'discontinuous local transform during form change')
 assert(max['legs deg'].v<27&&max['legs shift'].v<.339,'joint snap during a running leap')
 assert(max['wings deg'].v<12&&max['rider deg'].v<14,'articulation lost during running leap')
})
