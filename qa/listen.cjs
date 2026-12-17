const fs=require('node:fs')
module.exports=async({p,filename})=>{
  const total=3840
  await require('./take.cjs').take(p)
  await p.evaluate(require('./director.cjs'),{sequence:require('./sequence.cjs'),record:true,quality:1})
  await p.evaluate(require('./mix.cjs'),{source:require('./overture.cjs').toString(),total,volume:+(process.env.SCORE||1)})
  const result=await p.evaluate(async total=>{
    const {film,e}=qa
    e.render=()=>{}
    for(let i=0;i<total;i++){
      film.clock=i/60
      film.draw(i,0)
    }
    return {sound:await film.sound(),won:qa.game.victory}
  },total)
  console.log(result)
  const data=await p.evaluate(()=>{
    const pcm=qa.film.pcm,ctx=pcm.getChannelData(0),other=pcm.getChannelData(1)
    const data=new Int16Array(pcm.length/3)
    for(let i=0;i<data.length;i++){
      let power=0
      for(let j=0;j<3;j++)power+=ctx[3*i+j]+other[3*i+j]
      data[i]=Math.round(32767*Math.max(-1,Math.min(1,power/6)))
    }
    const bytes=new Uint8Array(data.buffer),s=[]
    for(let i=0;i<bytes.length;i+=16384)s.push(String.fromCharCode(...bytes.subarray(i,i+16384)))
    return btoa(s.join(''))
  })
  fs.writeFileSync('artifacts/'+filename+'.pcm',Buffer.from(data,'base64'))
}
