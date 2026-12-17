// Test pilot. Uses the same discrete inputs as a keyboard, never writes a position.
export function flyStage(stage,api=window.qa){
  const {step,dispatch,state:s,game}=api
  const forward={drive:1,boost:true}
  const report=()=>[stage,s.p.toArray().map(x=>+x.toFixed(1)),s.form,game.here,game.progress,s.health.toFixed(1),game.victory]
  const assert=(ok,reason)=>{if(!ok)throw new Error(reason+' '+JSON.stringify(report()))}
  const approach=(x,z,limit=2.45,fast=true)=>{
    for(let j=0;j<800;j++){
      const dx=x-s.p.x,dz=z-s.p.z,d=Math.hypot(dx,dz)
      if(d<limit&&s.speed<3.6){step(.16,{drive:-1});return}
      const steerError=Math.atan2(dx,-dz)-s.yaw-.202*s.turn
      const aim=Math.atan2(Math.sin(steerError),Math.cos(steerError))
      const speed=s.speed
      const stop=d<speed*speed/56.96+limit*.63||Math.abs(aim)>.79
      step(.05,{drive:stop?-1:1,boost:fast&&d>58&&!stop,steer:Math.abs(aim)>.039?Math.sign(aim):0})
    }
    assert(false,'missed waypoint '+[x,z])
  }
  const rise=level=>{
    dispatch('form2')
    for(let i=0;i<240&&s.p.y<level;i++)step(.1,{up:true})
    step(.472)
    assert(s.p.y>=level,'could not ascend')
  }
  const drop=level=>{
    for(let i=0;i<200&&s.p.y>level+5.64;i++)step(.051,{dive:true})
    step(.483)
    assert(Math.abs(s.p.y-level)<5.,'descent accuracy')
  }
  const battle=i=>{
    const node=game.nodes[i]
    assert(game.here===i,'wrong spire')
    if(s.form!==3)dispatch('form3')
    for(let n=0;n<42&&!s.grounded;n++)step(.064)
    assert(s.grounded,'bad landing')
    step(.76)
    dispatch('pulse')
    for(let n=0;n<120&&game.enemyCount(i)>0;n++){
      if(n>10&&n%42===0)dispatch('pulse')
      step(.1,{attack:true})
    }
    assert(!game.enemyCount(i),'guardian survived')
    step(.674)
    for(let n=0;n<72&&game.focus.distanceTo(node)>5.81;n++){
      const bearing=Math.atan2(node.x-s.p.x,s.p.z-node.z)-s.yaw
      const heading=Math.atan2(Math.sin(bearing),Math.cos(bearing))
      step(.06,{drive:Math.abs(heading)<.5?1:0,steer:Math.abs(heading)>.21?Math.sign(heading):0})
    }
    dispatch('use')
    step(1.064)
    assert(game.done(i),'unable to awaken')
  }
  if(stage==='road'){
    for(let i=0;i<260&&s.p.z>-38.74;i++)step(.02,forward)
    assert(s.grounded&&s.p.z<-38,'missed jump ledge')
    dispatch('jump')
    step(.48,forward)
    assert(!s.grounded,'failed to leave ground')
    for(let i=0;i<110&&!s.grounded;i++)step(.02,forward)
    assert(s.grounded&&s.p.z<-57,'missed the far bank')
    dispatch('form1')
    let touched=false
    for(let i=0;i<540;i++){
      step(.02,forward)
      if(s.wall)touched=true
      if(touched&&s.grounded&&s.p.y>=37&&!s.wall&&!s.crest)break
    }
    assert(touched&&s.p.y>=37,'waystone ascent')
    step(.498,forward)
    step(.389)
    assert(s.grounded&&game.here===0,'opening route')
  }
  if(stage==='waystone')battle(0)
  if(stage==='sky')rise(141)
  if(stage==='falls'){
    const site=game.nodes[1]
    approach(site.x,site.z+2)
    drop(site.y+17)
  }
  if(stage==='cataract')battle(1)
  if(stage==='cross')rise(183)
  if(stage==='watch'){
    const site=game.nodes[2]
    approach(site.x,site.z+2)
    drop(site.y+17)
  }
  if(stage==='observatory')battle(2)
  if(stage==='descent'){
    rise(168)
    approach(-43,-212,3)
    drop(game.gate.y)
  }
  if(stage==='align'){
    for(let n=0;n<80;n++){
      const angle=Math.atan2(game.gate.x-s.p.x,s.p.z-game.gate.z)-s.yaw-.21*s.turn
      const aim=Math.atan2(Math.sin(angle),Math.cos(angle))
      step(.05,{steer:Math.abs(aim)>.04?Math.sign(aim):0})
      if(n>17&&Math.abs(aim)<.04&&Math.abs(s.turn)<.02)break
    }
    step(.37)
  }
  if(stage==='vault'){
    approach(game.gate.x,game.gate.z-10,4,false)
    assert(game.victory,'vault did not open')
    step(.876)
  }
  return report()
}
export const stages=['road','waystone','sky','falls','cataract','cross','watch','observatory','descent','align','vault']
