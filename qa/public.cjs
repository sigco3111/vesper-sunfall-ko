// Exercise the same public page a visitor gets, with a clean, signed-out
// profile. Limit the checks to the game canvas and visible controls.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function verify(){
  const url=process.argv[2]||'http://127.0.0.1:4199/'
  const label=process.argv[3]||'web-test'
  fs.mkdirSync('artifacts',{recursive:true})
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']})
  const started=Date.now()
  try{
    const p=await b.newPage({viewport:{width:1536,height:864}})
    const errors=[]
    p.on('pageerror',err=>{console.error(err.message);errors.push(err.message)})
    p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))})
    p.on('response',res=>{if(res.status()>=400)console.error('status',res.status(),new URL(res.url()).pathname)})
    const response=await p.goto(url,{waitUntil:'domcontentloaded',timeout:70000})
    console.log('Page',response.status(),await p.title())
    assert(response.ok())
    const hud=p.locator('#form-name')
    const snapshot=async tag=>p.screenshot({path:'artifacts/'+label+'-'+tag+'.png'})
    try{
      await p.locator('#boot.done').waitFor({state:'attached',timeout:120000})
      console.log('ready',Date.now()-started,'ms')
      await p.waitForTimeout(840)
      await snapshot('start')
      assert.match(await hud.textContent(),/Running/)
      await p.keyboard.down('w')
      await p.keyboard.down('Shift')
      await p.waitForTimeout(1650)
      await p.keyboard.up('Shift')
      await p.keyboard.press('3')
      await p.keyboard.down('Space')
      await p.waitForTimeout(3620)
      await p.keyboard.up('Space')
      await p.keyboard.up('w')
      await snapshot('flight')
      assert.match(await hud.textContent(),/Flying/)
      await p.keyboard.press('Tab')
      await p.getByRole('heading',{name:'Rider guide'}).waitFor({timeout:5500})
      console.log('Public run, flight, guide OK')
      assert.deepEqual(errors,[])
    }catch(err){
      await snapshot('error')
      console.log((await p.locator('body').innerText()).slice(0,248))
      throw err
    }
  }finally{await b.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
