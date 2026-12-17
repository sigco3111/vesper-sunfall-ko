import {Engine} from './renderer.js'
import {Land,makeLand,FALLS} from './land.js'
import {cataracts} from './spray.js'
import {Vesper} from './beast.js'
import {monuments} from './monuments.js'
import {colossus} from './colossus.js'
import {leviathan} from './leviathan.js'
import {archives} from './archive.js'
import {geology} from './rocks.js'
import {forest} from './forest.js'
import {understory} from './understory.js'
import {Meadow} from './meadow.js'
import {roosts} from './roosts.js'
import {Motion,RATE,FLY} from './motion.js'
import {Chase} from './camera.js'
import {Frames} from './frames.js'
import {Controls} from './controls.js'
import {Journey} from './journey.js'
import {watchers} from './wardens.js'
import {lamplighter} from './lamps.js'
import {Effects} from './particles.js'
import {resonance} from './resonance.js'
import {Hud} from './hud.js'
import {Soundscape} from './audio.js'
import {Menu} from './menu.js'
import {readScans} from './scans.js'
import {highlands} from './highlands.js'
import {raiseTerrain} from './uplift.js'

const canvas=document.getElementById('view')
const boot=document.getElementById('boot')
let stopped=false,audio
function stop(message){
  if(stopped)return
  stopped=true
  document.querySelector('dialog[open]')?.close()
  if(audio){audio.play(false);audio.unavailable=true}
  boot.className='fault'
  document.getElementById('loading').textContent=message
  const reload=document.getElementById('retry')
  reload.hidden=false
  reload.onclick=()=>location.reload()
  reload.focus()
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  stop('Graphics connection lost. Reload to continue from your last save.')
})
const progress=async (n,what)=>{
  if(stopped)throw new Error('Startup interrupted')
  performance.mark('Vesper '+what)
  document.querySelector('.progress i').style.width=n+'%'
  document.getElementById('loading').textContent=what
  await new Promise(r=>requestAnimationFrame(r))
}
async function start(){
  const raising=raiseTerrain()
  await progress(9,'GATHERING LIGHT')
  const e=new Engine(canvas)
  e.prepare()
  const surfaces=readScans(e)
  const horizon=highlands(e)
  await progress(23,'LIFTING THE MOUNTAINS')
  const land=new Land(await raising)
  await progress(37,'FILLING THE BASIN')
  makeLand(e,land,await horizon)
  cataracts(e,FALLS)
  await progress(57,'RAISING THE SUN VAULT')
  const env=monuments(e,land)
  const resonate=resonance(e,env)
  colossus(e,land,env)
  leviathan(e,land,env)
  const project=archives(e,land)
  const contacts=geology(e,land,env)
  await progress(71,'GROWING THE CANOPY')
  const trees=forest(e,land,env)
  performance.mark('Vesper FOREST')
  land.skyline=null
  land.field=contacts
  trees.understory=understory(e,land)
  const flocks=roosts(e,land)
  const beast=new Vesper(e)
  const effects=new Effects(e,land,beast)
  await surfaces
  await progress(94,'ENTERING THE VALE')
  const events=[]
  audio=new Soundscape()
  function onEvent(type,data){
    if(type==='clear')chase.awaken(state,data.p,true)
    if(type==='attune')data.side=chase.awaken(state,data.p)
    hud.event(type,data)
    audio.event(type,data)
    effects.hit(type,data,state)
    if(type==='land')chase.pulse(Math.min(1.25,data.speed/24))
    if(type==='lock')chase.pulse(.184)
    if(type==='latch')chase.pulse(.356)
    if(type==='brush')chase.pulse(.393)
    if(type==='land'&&data.attack)game.slam(data.p,data.speed)
    if(type==='hit'||type==='pulse'||type==='surge')chase.pulse(.711)
    if(type==='damage'||type==='break')chase.pulse(.913)
    if(type==='recover'){
      chase.reset(state)
      effects.spill.clear()
      if(menu.photo){chase.photo=true;menu.lensInfo()}
      beast.resetFeet()
    }
    if(test)events.push([type,t])
  }
  const motion=new Motion(land,onEvent)
  const state=motion.s
  const test=!(typeof __VESPER_PUBLIC__!=='undefined'&&__VESPER_PUBLIC__)&&new URLSearchParams(location.search).has('qa')
  const game=new Journey(motion,env,onEvent,!test)
  const keepers=watchers(e,game,(p,heavy)=>audio.debris(p,heavy,e.camera))
  const lights=lamplighter(e,env)
  const chase=new Chase(e,land,state)
  const frames=new Frames(e,beast.rig,game)
  const meadow=new Meadow(e,land)
  meadow.update(state.p,true)
  function dispatch(action){
    if(stopped)return
    if(menu.handle(action))return
    if(game.action(action))return
    if(action.startsWith('form'))motion.select(+action[4])
    if(action==='center')chase.center()
    if(action==='return'){game.returnToStart();chase.reset(state);beast.resetFeet();effects.prints.clear();effects.spill.clear();hud.intro();frames.reset()}
    if(action==='evade'&&state.form===FLY)action='leftRoll'
    if(action==='use'&&state.form===FLY)action='rightRoll'
    motion.key(action)
  }
  const controls=new Controls(canvas,dispatch,()=>audio.wake(),chase,state)
  const hud=new Hud(e,game,controls,chase,dispatch)
  let heldInput={}
  const nextFrame=()=>{
    if(!menu.photo)return
    for(let i=0;i<4;i++)tick(RATE,heldInput)
  }
  const menu=new Menu({e,game,land,chase,hud,audio,controls,dispatch,test,beast,nextFrame})
  addEventListener('resize',()=>e.resize())
  let last=performance.now(),t=0,pool=0
  const debug={e,land,state,beast,env,trees,meadow,motion,chase,controls,events,dispatch,game,effects,hud,audio,menu,frames,
    get p(){return state.p},get time(){return t},manual:false,hold:false,step(seconds,input={}){
      const i={drive:0,steer:0,boost:false,up:false,dive:false,...input}
      for(let j=0;j<Math.round(seconds/RATE);j++)tick(RATE,i)
      meadow.update(state.p,true)
    }}
  function tick(dt,input){
    const record=!debug.hold&&!menu.photo
    if(record)frames.begin()
    t+=dt
    if(!debug.manual){
      if(state.health>0)motion.update(dt,input)
      game.update(dt,input)
      if(!menu.photo)chase.update(state,dt,input,t)
      hud.tick(dt)
    }
    beast.update(state,dt,t,land,(p,l,speed)=>{
      effects.step(p,l,speed,state)
      audio.stepAt(state,l,speed)
    })
    effects.tick(dt,t,state,game)
    if(record)frames.end()
  }
  function render(now){
    if(stopped)return
    const dt=Math.max(0,Math.min((now-last)/1000,.08))
    last=now
    const input=controls.read()
    if(!menu.paused)heldInput={...input,lookX:0,lookY:0}
    if(menu.page){
      if(e.needsDraw)e.render()
      requestAnimationFrame(render)
      return
    }
    if(!debug.hold&&!menu.paused){
      if(!test&&!document.hidden)e.pace(dt)
      pool+=dt*(game.hitStop>0?.19:1.)
      game.hitStop=Math.max(0,game.hitStop-dt)
    }
    while(pool>=RATE){tick(RATE,input);pool-=RATE}
    if(menu.photo)chase.update(state,dt,input,t)
    audio.update(state,game,chase.yaw,e.u.uNight.value)
    const still=menu.photo||debug.hold
    const frame=frames.present(t,still?1:pool/RATE,RATE)
    if(still)frames.reset()
    e.u.uTime.value=frame.time
    e.u.uSpeed.value.copy(frame.s.vel)
    e.u.uFlash.value=state.flash
    e.u.uMode.value.set(state.run,state.climb,state.fly,state.fight)
    e.u.uDamage.value=state.damage
    env.update(frame.time,game.gateCharge)
    resonate(game)
    project(game)
    flocks(frame.time,frame.game)
    const next=keepers(frame.time,frame.s,frame.game.enemies)
    lights(frame.time,next)
    effects.draw(frame.time,frame.s,frame.game,frame.world)
    if(!menu.photo)hud.update(frame.game.enemies)
    meadow.update(state.p)
    e.render()
    requestAnimationFrame(render)
  }
  tick(RATE,controls.read())
  render(last)
  if(test)window.qa=debug
  await progress(100,'ENTERING THE VALE')
  if(!stopped)boot.classList.add('done')
}
start().catch(error=>{
  console.error(error)
  stop(/WebGL|context/i.test(error.message)?
    'Vesper needs WebGL 2. Enable hardware acceleration in your browser or open this file in another browser.':
    'The valley could not load. Try reloading or open Vesper.html in a recent browser.')
})
