import assert from 'node:assert/strict'
import {test} from 'node:test'
import {simulate} from './simulate.mjs'
import {VENTS} from '../src/land.js'
import {flyStage,stages} from './traverse.mjs'

test('sprint, jump, climb, fight at each spire and fly through the unlocked vault without teleporting',()=>{
  const api=simulate()
  for(const stage of stages){
    const out=flyStage(stage,api)
    if(process.env.TRACE)console.log(out)
  }
  const {events,game,state:s}=api
  assert.equal(game.count,3)
  assert.equal(game.progress,7)
  assert.equal(game.victory,true)
  assert.equal(events.filter(e=>e==='attune').length,3)
  assert.equal(events.filter(e=>e==='break').length,6)
  assert.equal(events.filter(e=>e==='win').length,1)
  assert(events.includes('impact')&&events.includes('pulse')&&events.includes('slash'))
  assert(s.health>0)
  assert(!events.includes('down'))
})
test('locked spires, pulse cooldown, damage grace, death recovery and restart',()=>{
  const {state:s,motion,events,game,step,dispatch}=simulate()
  motion.reset(VENTS[0])
  step(.14)
  dispatch('use')
  assert.equal(game.progress,0)
  dispatch('pulse')
  step(1.26)
  dispatch('pulse')
  step(.71)
  assert.equal(events.filter(e=>e==='pulse').length,1)
  assert(s.pulseLock>0)
  game.damage(32,game.nodes[0])
  game.damage(32,game.nodes[0])
  assert.equal(s.health,68)
  step(1.09)
  game.damage(100,game.nodes[0])
  assert.equal(s.health,0)
  step(2.63)
  assert.equal(s.health,100)
  assert.equal(game.death,0)
  assert(events.includes('recover'))
  game.restart({mask:3})
  assert.equal(game.count,2)
  assert.equal(game.target,2)
  game.clear()
  assert.equal(game.count,0)
  assert.equal(game.enemies.filter(e=>e.life>0).length,6)
})
test('a return during recovery does not force another respawn',()=>{
  const api=simulate()
  const {state:s,game,step,events}=api
  game.damage(150,game.nodes[0])
  game.returnToStart()
  step(7.83,{drive:1})
  assert(s.p.z<-24)
  assert.equal(game.death,0)
  assert(!events.includes('recover'))
})

test('a pulse begun during the first swing is queued, then spends its energy once',()=>{
  const {dispatch,step,events,state:s}=simulate()
  dispatch('form3')
  step(.98)
  dispatch('strike')
  step(.04)
  dispatch('pulse')
  assert.equal(s.power,100)
  step(1.349,{attack:true})
  assert.equal(events.filter(name=>name==='pulse').length,1)
  assert.equal(events.filter(name=>name==='slash').length,1)
  assert(s.pulseLock>2.8&&s.power<100)
})

test('archive discoveries survive a return, can be replayed, and never advance the spire count',()=>{
  const {motion,state:s,game,dispatch,step,events}=simulate()
  for(const i of [0,1,1]){
    motion.reset()
    s.p.copy(game.memories[i])
    s.p.y-=1.61;s.p.z+=3.27
    s.intro=0
    step(.72)
    game.pick(3+i)
    assert.equal(game.nearLog,i)
    dispatch('use')
    assert.equal(game.target,0)
    assert.equal(game.listening.index,i)
    assert.equal(game.heard,i?3:1)
    assert.equal(game.progress,0)
    game.returnToStart()
    assert.equal(game.listening,null)
  }
  assert.equal(events.filter(evt=>evt==='echo').length,3)
  game.restart({mask:7,heard:3})
  game.pick(3)
  assert.equal(game.name,'The Tender')
  game.pick()
  assert.equal(game.target,-1)
  assert.equal(game.heard,3)
  game.clear()
  assert.equal(game.heard,0)
})

test('the High Warden telegraphs a single expanding wave that a jump or evade avoids',()=>{
  const run=action=>{
    const {game,motion,state:s,dispatch,events,step}=simulate()
    motion.reset(VENTS[2])
    const boss=game.enemies.find(f=>f.elite)
    for(let f of game.enemies)if(!f.elite)f.reset(true)
    step(.12)
    game.hurt(boss,92,'impact')
    step(.82)
    assert.equal(boss.state,'charge')
    assert.equal(game.shock,null)
    step(.49)
    assert(game.shock)
    const range=boss.p.distanceTo(s.p)
    assert(range>5&&range<13)
    if(action==='combat leap')dispatch('form3')
    if(action==='jump'||action==='combat leap')dispatch('jump')
    step(.31)
    if(action==='evade')dispatch('evade')
    step(1.446)
    assert.equal(game.shock,null)
    assert.equal(events.filter(x=>x==='surge').length,1)
    return s.health
  }
  assert.equal(run(null),69)
  assert.equal(run('jump'),100)
  assert.equal(run('combat leap'),100)
  assert.equal(run('evade'),100)
})

test('only a well timed evade into a committed rush refreshes the pulse',()=>{
  function duel(at){
    const {motion,state:s,game,dispatch,step,events}=simulate()
    motion.reset(VENTS[0])
    dispatch('form3')
    for(let i=0;i<300&&game.enemies[0].state!=='wind';i++)step(.01)
    const foe=game.enemies[0]
    assert.equal(foe.state,'wind')
    step(at)
    s.pulseLock=3.6;s.power=56
    if(at)dispatch('evade')
    const energy=s.power
    step(1.84-at)
    return {hp:s.health,power:energy,pulse:s.pulseLock,perfect:events.filter(t=>t==='perfect').length}
  }
  const idle=duel(0),early=duel(.28),counter=duel(1.161),late=duel(1.661)
  assert(idle.hp<100&&late.hp<100)
  assert(early.pulse>0&&late.pulse>0&&!early.perfect&&!late.perfect)
  assert.deepEqual(counter,{hp:100,power:79,pulse:0,perfect:1})
})

test('climb from the water up the Tidebearer hull and recessed promenade',()=>{
  const {state:s,dispatch,step,events}=simulate()
  s.p.set(-84.51,-.24,-227.51)
  s.yaw=.2832;s.intro=0
  step(.67)
  assert(s.water)
  dispatch('form1')
  for(let i=0;i<480&&!(s.p.y>15.47&&s.grounded&&!s.crest&&!s.wall);i++)step(.02,{drive:1,boost:true})
  assert(s.p.y>15.47&&s.grounded&&!s.crest&&!s.wall,'height '+s.p.y)
  assert.equal(events.filter(x=>x==='crest').length,1)
  dispatch('form2')
  step(3.017,{drive:1,up:true})
  assert(s.p.y>32.,'launch blocked')
})
