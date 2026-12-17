const assert=require('node:assert/strict')
module.exports=async({p,filename,snap})=>{
 await p.evaluate(()=>{
  qa.hold=true;qa.hud.visibility(true)
  qa.dispatch('return')
  qa.step(.399)
 })
 async function pose(name,t,keys={},point=null,action=null){
  const data=await p.evaluate(([t,keys,point,action])=>{
    const {state:s,e,beast:a}=qa
    if(action)qa.dispatch(action)
    qa.step(t,keys)
    if(point){
      const c=e.camera,axis=s.p.clone()
      c.position.copy(axis).add(axis.clone().set(...point.slice(0,3)))
      axis.y+=point[3];axis.z+=point[4]||0
      c.lookAt(axis)
      c.fov=point[5]||49
      c.updateProjectionMatrix();c.updateMatrixWorld()
      e.u.uFocus.value.copy(axis)
    }
    return [s.p.y,s.p.z,s.speed,s.intro,s.transition,a.phase,+s.grounded].map(x=>+x.toFixed(3))
  },[t,keys,point,action])
  console.log(name,data.join(' '))
  await p.waitForTimeout(103)
  await snap(filename+'-'+name)
  return data
 }
 const run={drive:1},boost={...run,boost:true}
 const side=[-6.74,2.032,-.08,1.828,.318,47]
 await pose('turn',.343,run)
 await pose('step',.366,run)
 await pose('go',.491,run)
 for(let i=0;i<6;i++)await pose('walk'+i,.165,run,side)
 await pose('gather',1.257,boost,side)
 for(let i=0;i<6;i++)await pose('gallop'+i,.103,boost,side)
 await pose('rush',.998,boost)
 await pose('load',.088,boost,side,'jump')
 await pose('kick',.148,boost,side)
 await pose('lift',.437,boost)
 await pose('clear',.541,boost,[-6.5,.66,4,1.827])
 await pose('flare',.735,boost,side)
 const hit=await pose('impact',.124,boost,side)
 assert.ok(hit[6]&&hit[1]<-57,'the landing must be on the opposite bank')
 await pose('return',.75,{},null,'return')
 for(let i=0;i<10;i++)await pose('launch'+i,.231,{},i%2===0?[-7.5,2.8,7.7,1.75,.41,55]:null,i===0?'form2':null)
 await pose('float',.324)
 console.log('feedback',await p.evaluate(()=>qa.events))
}
