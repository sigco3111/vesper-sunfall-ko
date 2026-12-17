// One uninterrupted controller recording for the film. The cut list can
// omit travel time but never changes the simulated result of any input.
import {simulate} from './simulate.mjs'
import {stages,flyStage} from './traverse.mjs'
import {pathToFileURL} from 'node:url'

export function choreography(live,stages,flyStage){
  const {game,state:s}=live
  const marks={},events=[],tape=[],samples=[]
  let t=0,last='',recent=0
  function collect(){
    for(let item of live.events.splice(0)){
      let kind=Array.isArray(item)?item[0]:item
      if(!['servo','brush','step'].includes(kind))events.push([t,kind])
    }
  }
  const press=k=>{live.dispatch(k);tape.push([t,k]);collect()}
  const advance=(time,keys={})=>{
    const key=JSON.stringify(keys)
    if(key!==last){last=key;tape.push([t,keys])}
    for(let j=0;j<Math.round(time*100);j++){
      live.step(.01,keys)
      t++;collect()
      if(t-recent>=50){
        samples.push([t,...s.p.toArray(),s.yaw,s.speed,s.form,s.health].map(v=>+v.toFixed(2)))
        recent=t
      }
    }
  }
  const api={...live,step:advance,dispatch:press}
  advance(8)
  for(const name of stages){
    marks[name]=t
    if(name==='vault'){
      // With the full ring lit, accelerate through the whole aperture.
      advance(1.687,{drive:1,boost:true})
      press('rightRoll')
      advance(2.452,{drive:1,boost:true})
      advance(2.341,{drive:1,up:true})
      advance(1.714,{drive:-1,up:true})
      advance(8.92)
    }else flyStage(name,api)
    if(name==='waystone'){
      advance(2.44)
      marks.swoop=t
      press('form2')
      advance(1.68,{drive:1,steer:.151})
      advance(2.61,{drive:1,steer:.178,dive:true})
      advance(1.49,{drive:1,dive:true})
      advance(1.76,{drive:1,up:true,steer:-.36})
      advance(.817,{drive:-1,up:true})
    }
  }
  return {marks,tape,events,samples,t,finished:game.victory}
}
export function take(){return choreography(simulate(),stages,flyStage)}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const a=take()
  console.log(a.marks,a.t,a.tape.length,a.finished)
  console.log(a.events.map(([t,s])=>t+' '+s).join('  '))
  for(const row of a.samples)if(row[0]<3410||row[0]>a.marks.vault||row[0]%500===0)console.log(row.join(' '))
}
