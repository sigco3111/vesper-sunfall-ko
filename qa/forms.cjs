module.exports=async({p,snap,filename})=>{
 await p.evaluate(()=>qa.manual=true)
 for(let [tag,x,y,z,tx,ty,tz,fly,climb,fight] of [
   ['',0,3.52,8.4,0,2.46,0,0,0,0],
   ['back',0,3.7,7.9,0,2.62,0,0,0,0],
   ['fly',0,6.2,10.5,0,2.62,0,1,0,0],
   ['above',1,10,1,0,1.6,0,1,0,0],
   ['flying',5.7,3.,-8,0,1.3,0,1,0,0],
   ['climb',4.29,4.46,-6.28,0,1.37,-.29,0,1,0],
   ['combat',4.61,3.63,-6.76,0,1.69,0,0,0,1],
   ['roar',2.92,3.83,7.95,0,1.63,0,0,0,1],
 ]){
    await p.evaluate(([tag,x,y,z,tx,ty,tz,fly,climb,fight])=>{
      const {e,state,p}=qa
      if(tag)state.q.identity()
      Object.assign(state,{fly,climb,fight})
      p.y=44+fly*11
      e.camera.position.set(x,p.y+y,z)
      e.camera.lookAt(tx,p.y+ty,tz)
    },[tag,x,y,z,tx,ty,tz,fly,climb,fight])
    await p.waitForTimeout(145)
    await snap(filename+tag)
 }
}
