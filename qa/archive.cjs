const assert=require('node:assert/strict')
module.exports=async({p,snap,filename})=>{
  await p.evaluate(()=>qa.hold=true)
  for(const i of [0,1]){
    await p.keyboard.press('m')
    await p.locator('[data-track="'+(3+i)+'"]').click()
    await p.waitForTimeout(235)
    await snap(filename+'-map'+i)
    await p.keyboard.press('m')
    assert.equal(await p.evaluate(()=>qa.game.target),3+i)
    const at=await p.evaluate(i=>{
      const {game:g,state:s}=qa,site=g.memories[i]
      qa.motion.reset()
      s.p.set(site.x,site.y-1.61,site.z+3.87)
      s.grounded=true;s.intro=0;s.yaw=0
      qa.chase.reset(s);qa.beast.resetFeet();qa.step(.68)
      return {p:s.p.toArray(),near:g.nearLog}
    },i)
    console.log('arrival',at)
    await p.waitForTimeout(347)
    await snap(filename+'-at'+i)
    assert.equal(at.near,i)
    await p.keyboard.press('e')
    await p.evaluate(()=>qa.step(3.21))
    await p.waitForTimeout(771)
    await snap(filename+'-view'+i)
    console.log(await p.evaluate(()=>[qa.game.listening,qa.game.heard,qa.game.name,qa.state.p.toArray(),qa.chase.eye.toArray()]))
    assert.equal(await p.evaluate(()=>qa.game.heard),(2<<i)-1)
    assert.equal(await p.evaluate(()=>qa.game.count),0)
    await p.evaluate(()=>qa.step(9))
    assert.equal(await p.evaluate(()=>qa.game.listening),null)
  }
  await p.keyboard.press('m')
  await p.locator('[data-track="4"]').click()
  await p.waitForTimeout(312)
  await snap(filename+'-done')
}
