import {simulate} from './simulate.mjs'
import {ride} from './riding.mjs'
const api=simulate(),{state:s,events,game}=api
let last=0
for(let i=-217;i<(+process.argv[2]||1100);i++){
 const keys=ride(i,api)
 api.step(.01,keys)
 const changed=events.length>last
 if(i>=0&&(changed||i%(+process.argv[3]||25)===0)&&i>=(+process.argv[4]||0))
   console.log(i,s.p.toArray().map(x=>x.toFixed(1)).join(' '),'v',s.speed.toFixed(1),s.vel.y.toFixed(1),'yaw',s.yaw.toFixed(2),s.wall?'grip':s.crest?'crest':s.grounded?'ground':'air','hp',s.health.toFixed(0),events.slice(last).join(','))
 last=events.length
}
