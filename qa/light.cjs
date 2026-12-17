module.exports=async({p,snap,filename})=>{
 await snap()
 await p.evaluate(()=>{qa.hold=true})
 for(let [name,x,y,z] of [['a',-.49,.35,-1],['b',-.64,.418,-1],['c',-.37,.39,-1],['d',-.433,.545,-1],['e',.61,.358,-1]]){
   await p.evaluate(([x,y,z])=>{
    const {sun,u,shadows}=qa.e
    sun.set(x,y,z).normalize()
    for(const map of shadows)map.previous.set(0,-2000,0)
   },[x,y,z])
   await p.waitForTimeout(169)
   await snap(filename+'-'+name)
 }
}
