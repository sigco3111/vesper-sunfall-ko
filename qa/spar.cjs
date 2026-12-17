module.exports=async({p,snap,filename})=>{
 const {flyStage}=await import('./traverse.mjs')
 await p.evaluate(()=>{qa.hold=true})
 await p.evaluate(flyStage,'road')
 const read=()=>p.evaluate(()=>{
   let {game,state}=qa
   return [state.p.toArray().map(x=>x.toFixed(1)),state.form,Math.round(state.health),game.here,game.enemies[0].life,game.enemies[0].state,game.progress,qa.events.splice(0).map(x=>x[0])]
 })
 console.log('start',await read())
 await p.waitForTimeout(140)
 await snap(filename+'-arrive')
 for(let [tag,dur,key,drive] of [['ready',.935,'Digit4',0],['charge',.641,'',0],['attack',.386,'KeyF',0],['strike',.747,'',.21],['impact',.218,'KeyJ',0],['scatter',.34,'',0],['settle',1.15,'',0],['done',1.3,'KeyE',0]]){
   if(key)await p.keyboard.press(key)
   await p.evaluate(([dur,drive])=>qa.step(dur,{drive}),[dur,drive])
   console.log(tag,await read())
   await p.waitForTimeout(139)
   await snap(filename+'-'+tag)
 }
}
