module.exports=async({p,snap,filename})=>{
 await snap(filename)
 await p.evaluate(()=>{qa.hold=true})
 let order=[
   ['run',1.624,'',1,0,1],
   ['jump',.605,'Space',1,0,1],
   ['land',1.2,'',1,0,1],
   ['latch',1.3,'Digit2',1,0,1],
   ['climb',.51,'',1,0,1],
   ['top',.958,'',1,0,1],
   ['shift',.492,'Digit3',1,0,0,1],
   ['lift',1.32,'',1,0,1,1],
   ['bank',1.,'',1,1,1,1],
   ['dive',.927,'',1,0,1,0,1],
   ['drop',.743,'Digit4',1,0],
   ['stop',2.78,'',0,0]
 ]
 for(let [tag,dur,key,drive,steer,boost,up,dive] of order){
    if(key)await p.keyboard.press(key)
    const result=await p.evaluate(([dur,input])=>{
      qa.step(dur,input)
      let s=qa.state
      return [s.p.toArray().map(x=>x.toFixed(2)),s.form,s.grounded,!!s.wall,qa.events.splice(0)]
    },[dur,{drive,steer,boost:!!boost,up:!!up,dive:!!dive}])
    console.log(tag,result)
    await p.waitForTimeout(85)
    await snap(filename+'-'+tag)
 }
}
