import {Scene} from 'three'
import {Land,VENTS} from '../src/land.js'
import {monuments} from '../src/monuments.js'
import {colossus} from '../src/colossus.js'
import {leviathan} from '../src/leviathan.js'
import {archives} from '../src/archive.js'
import {Motion,RATE} from '../src/motion.js'
import {Journey} from '../src/journey.js'

const land=new Land()
const e={scene:new Scene(),material:()=>null,cast:m=>m}
const env=monuments(e,land)
colossus(e,land,env)
leviathan(e,land,env)
archives(e,land)
export const simulate=()=>{
  let game
  const events=[]
  const emit=(type,d)=>{
    events.push(type)
    if(type==='land'&&d.attack)game.slam(d.p,d.speed)
  }
  const motion=new Motion(land,emit)
  game=new Journey(motion,env,emit,false)
  const state=motion.s
  const dispatch=key=>{
    if(game.action(key))return
    if(key.startsWith('form'))motion.select(+key[4])
    else motion.key(key)
  }
  const step=(seconds,keys={})=>{
    const input={drive:0,steer:0,boost:false,up:false,dive:false,...keys}
    for(let i=0;i<Math.round(seconds/RATE);i++){
      if(state.health>0)motion.update(RATE,input)
      game.update(RATE,input)
    }
  }
  return {state,events,dispatch,step,motion,game}
}
