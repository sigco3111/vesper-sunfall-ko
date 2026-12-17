const assert=require('node:assert/strict')
const take=async p=>{
  const {marks,events,tape,t}=require('./take-input.json')
  await p.keyboard.press('v')
  await p.evaluate(({tape,marks})=>{
    const {game,dispatch,hud,state:s}=qa
    qa.hold=true
    game.clear()
    dispatch('return')
    hud.visibility(true)
    qa.events.length=0
    const film=qa.film={tape,marks,t:0,i:0,input:{},zero:qa.time}
    film.advance=end=>{
      while(film.t<end){
        while(film.i<tape.length&&tape[film.i][0]===film.t){
          const action=tape[film.i++][1]
          if(typeof action==='string')dispatch(action)
          else film.input=action
        }
        const delta=Math.min(end-film.t,(tape[film.i]?.[0]||end)-film.t)
        qa.step(delta*.01,film.input)
        film.t+=delta
      }
    }
  },{tape,marks})
  return {marks,events,t}
}
module.exports=async({p})=>{
  const {marks,events,t}=await take(p)
  const results=await p.evaluate(({marks,t})=>{
    const {game,film,state:s}=qa
    const rows=[]
    const stations=[...Object.values(marks),3209,3417,3445,3511,3543,3623,3690,13500,t]
    for(let time of stations.sort((a,b)=>a-b)){
      film.advance(time)
      rows.push([time,...s.p.toArray(),s.yaw,s.water?1:0,s.health,game.progress].map(x=>+x.toFixed(2)))
    }
    return {rows,won:game.victory,water:rows.filter(r=>r[5]).length,events:qa.events.filter(e=>!['servo','brush'].includes(e[0])).map(([s,t])=>Math.round((t-film.zero)*100)+' '+s)}
  },{marks,t})
  console.table(results.rows)
  console.log(results.events.join(' '))
  assert(results.won&&results.water>=3)
}
module.exports.take=take
