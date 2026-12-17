const {plan,install}=require('./flight.cjs')
async function setup(p,q=3){
 await p.keyboard.press('v')
 await p.evaluate(async({source,plan,q})=>{
   const {e,audio,meadow}=qa
   qa.hold=true;audio.muted=true
   let render
   await new Promise(resolve=>{window.requestAnimationFrame=callback=>{render=callback;resolve()}})
   e.setQuality(q)
   const ms=performance.now()
   render(ms)
   if(qa.time>6)throw Error('Timed out synchronizing animation')
   qa.step(6-qa.time)
   const shot=(0,eval)('('+source+')')(qa,plan)
   const update=meadow.update.bind(meadow)
   meadow.update=(pos,force=false)=>{if(!force)update(pos,true)}
   shot.present=()=>render(ms)
   shot.start=qa.time
   qa.hold=false
 },{source:install.toString(),plan:plan(),q})
}
async function survey(p){
 return await p.evaluate(()=>{
   const {shot,game,beast:a,state:s,land}=qa
   let prev=0
   const data=[]
   const world=(b,x=0,y=0,z=0)=>s.p.clone().set(x,y,z).applyMatrix4(b.matrixWorld)
   const relative=(...a)=>world(...a).sub(s.p).toArray()
   const nodes=[a.trunk,a.head.skull,a.rider.body,...a.wings.map(w=>w.hook)]
   for(let t=0;t<=shot.end;t++){
     shot.advance(t)
     const yaw=s.yaw+Math.round((prev-s.yaw)/6.283185307179586)*6.283185307179586
     prev=yaw
     const vec=[...s.p.toArray(),yaw,s.speed,s.bank,...s.sweep,
       ...nodes.flatMap(b=>relative(b)),...relative(a.head.skull,.359,.058,-.594),
       ...relative(a.rider.body,0,.559,-.085),...game.enemies[0].p.toArray(),s.vel.y,
       ...relative(a.head.skull,.91,.136,-1.138),...relative(a.rider.body,1.15,.823,-1.179)]
     data.push(vec.map(f=>Math.round(f*1e5)*1e-5))
   }
   return {data,events:qa.events.filter(([name])=>name!=='servo').map(([name,t])=>[Math.round((t-shot.start)*100),name]),
      end:shot.end,won:game.victory,health:s.health}
 })
}
module.exports=async({p,filename})=>{
 await setup(p,2)
 const info=await survey(p)
 const {data,events,end,won,health}=info
 require('node:fs').writeFileSync('artifacts/'+filename+'.json',JSON.stringify(info))
 console.log('Flight',end,won,health,events.map(a=>a.join(' ')).join(' '))
 const samples=[100,385,751,1100,1300,1660,1990,2300,2420,2540,2670,3200,3420,3560,3660,3870,4250,4475,4710,4900,5190,5400,5700,5790,5870,5990,6240,6700]
 for(let i of samples)console.log(i,data[i].slice(0,8).map(n=>+n.toFixed(2)).join(' '))
 const supported=await p.evaluate(async()=>{
   let r=[]
   for(const codec of ['avc1.640034','avc1.640033','avc1.640032','avc1.64002a']){
     const {supported}=await VideoEncoder.isConfigSupported({codec,width:3840,height:2160,framerate:60,bitrate:68000000,hardwareAcceleration:'prefer-software',avc:{format:'avc'}})
     r.push([codec,supported])
   }
   return r
 })
 console.log(supported)
}
module.exports.setup=setup;module.exports.survey=survey
