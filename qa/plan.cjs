const {writeFileSync}=require('node:fs')
module.exports=async({p,snap,filename})=>{
  const map=await p.evaluate(()=>{
    qa.hold=true;qa.dispatch('return');qa.step(.631)
    qa.hud.visibility(true)
    const canvas=document.createElement('canvas')
    const {land}=qa,s=2,w=320,h=320
    canvas.width=s*w*2
    canvas.height=s*h*2
    const g=canvas.getContext('2d')
    g.translate(w*s,(h+160)*s)
    g.scale(s,s)
    for(let x=-w;x<w;x++)for(let z=-h-160;z<h-160;z++){
      const y=land.ground(x,z)
      const n=land.normal(x,z)
      const v=Math.round(23+.68*y-14*n.x-20*n.z)
      g.fillStyle=y<=0?'#0d2234':'hsl('+(130-.8*y)+' 31% '+v+'%)'
      g.fillRect(x,z,1,1)
    }
    for(let t of land.solids){
      if(!t.name||!t.rx||!t.rz)continue
      g.save();g.translate(t.x,t.z);g.rotate(-t.yaw||0)
      g.fillStyle=t.name.startsWith('The')?'#f08e36':'#181011'
      g.strokeStyle=t.name==='Lane'?'#ffffe4':'#dace7a'
      g.lineWidth=.52
      g.beginPath()
      if(t.circle)g.arc(0,0,t.rx,0,6.284)
      else g.rect(-t.rx,-t.rz,t.rx*2,t.rz*2)
      g.fill();g.stroke();g.restore()
    }
    g.font='6px sans-serif';g.fillStyle='#fff';g.strokeStyle='#0006';g.lineWidth=.56
    for(let i=-300;i<=300;i+=25){
      g.beginPath();g.moveTo(i,-480);g.lineTo(i,160);g.stroke()
      for(let j=-475;j<160;j+=125){g.fillText(''+i,i+.5,j+6.5)}
    }
    for(let j=-475;j<160;j+=25){
      g.beginPath();g.moveTo(-320,j);g.lineTo(320,j);g.stroke()
      for(let i=-300;i<=300;i+=125)g.fillText(''+j,i+6,j-1)
    }
    return canvas.toDataURL()
  })
  writeFileSync('artifacts/'+filename+'-plan.png',Buffer.from(map.split(',')[1],'base64'))
  await p.evaluate(()=>{
    const o=qa.env.vines.filter(o=>o.x>51&&o.x<100&&o.z< -291&&o.z> -379).sort((a,b)=>b.length-a.length)[0]
    const {camera:c,u}=qa.e
    c.position.set(o.x-2.21,o.y-2.69,o.z+4.25)
    c.lookAt(o.x,o.y-1.841,o.z)
    c.fov=61;c.updateProjectionMatrix();c.updateMatrixWorld()
    qa.state.p.copy(c.position)
    u.uPlayer.value.copy(c.position)
    u.uFocus.value.copy(c.position).addScalar(.02)
  })
  await p.waitForTimeout(234)
  await snap(filename+'-sprig')
  await p.evaluate(()=>{qa.manual=true;qa.step(.98)})
  await p.waitForTimeout(231)
  await snap(filename+'-breeze')
}
