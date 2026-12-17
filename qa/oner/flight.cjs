// Record the ride as controller inputs. One tick is one hundredth of a second.
// The save is at dawn with the two far receptors already powered.
const start=[
 [0,{}],[800,{drive:1,boost:true}],[1218,'jump'],[1416,'form1'],[2292,{}],
 [2331,'form3'],[2407,'pulse'],[2407,{attack:true}],[2557,{}],[2624,'use'],
 [2974,'form2'],[2974,{drive:1,steer:.151}],[3142,{drive:1,steer:.178,dive:true}],
 [3403,{drive:1,dive:true}]
]
// [ticks, stick x, climb (+1) or dive (-1), throttle, boost, button]
const route=[
  [80,-.21,-1],
  [20,-.21,1],
  [78,-.688,1],
  [113,-.053,1],
  [146,0.503,1],
  [167,0.67,1],
  [104,0.45,1],
  [151,0.48,1,1,true],
  [111,0.334,0,1,true],
  [142,0.164,0,1,true],
  [56,0.08,-1,1,true],
  [145,0,0,1,true],
  [189,-0.91],
  [41,-0.91,1],
  [72,-0.65,1],
  [176,-0.32,1,1,true],
  [68,-0.21,1,1,true],
  [110,-0.192,0,1,true],
  [133,0.074,0],
  [163,0.173,-1,1,true],
  [32,0.132,0,1,true],
  [153,0.174,0,1,true,"rightRoll"],
  [116,0.172,0,1,true],
  [238,0.056,1],
  [214,-0.141,1,0.735],
  [209,0.054,0,0.347],
  [212,0,0,0.273]
]
function plan(list=route){
 const tape=start.map(([t,action])=>[t,action])
 let time=3452
 for(const [ticks,steer=0,y=0,drive=1,boost=false,key] of list){
   if(key)tape.push([time,key])
   tape.push([time,{drive,steer,up:y>0,dive:y<0,boost}])
   time+=ticks
 }
 return {tape,start:3452,time}
}
function install(api,{tape,time}){
 const {game,state}=api
 game.restart({mask:6})
 if(api.hud){
   api.dispatch('return');api.hud.visibility(true)
 }else game.returnToStart()
 api.events.length=0
 const shot=api.shot={t:0,input:{},end:time,cursor:0}
 shot.advance=end=>{
   if(end<shot.t||!Number.isInteger(end))throw Error('Timeline must be continuous and monotone')
   while(shot.t<end){
     while(shot.cursor<tape.length&&tape[shot.cursor][0]===shot.t){
       const action=tape[shot.cursor++][1]
       if(typeof action==='string')api.dispatch(action)
       else shot.input=action
     }
     const n=Math.min(end,tape[shot.cursor]?.[0]??end)-shot.t
     api.step(n*.01,shot.input);shot.t+=n
   }
 }
 return shot
}
function trace(api,from=0,to=api.shot.end,stride=50){
 const rows=[],{shot,state:s}=api
 for(let t=from;t<=to;t+=stride){
   shot.advance(t)
   rows.push([t,...s.p.toArray(),s.yaw,s.speed,s.vel.y,s.bank,...s.sweep,s.power].map(x=>+x.toFixed(2)))
 }
 return rows
}
module.exports={plan,install,trace,route}
if(require.main===module)(async()=>{
 const {simulate}=await import('../simulate.mjs')
 const api=simulate()
 const use=process.argv[2]?JSON.parse(process.argv[2]):route
 const {time}=install(api,plan(use))
 const rows=trace(api,+(process.env.FROM||3500),undefined,+(process.env.STEP||25))
 console.log(rows.map(r=>r.join(' ')).join('\n'))
 console.log([...new Set(api.events)],api.game.victory)
})()
