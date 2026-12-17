const fs=require('node:fs')
const sequence=require('./sequence.cjs')
const director=require('./director.cjs')
module.exports=async({p,filename})=>{
  await require('./take.cjs').take(p)
  await p.evaluate(director,{sequence,quality:+(process.env.QUALITY||2)})
  if(process.env.TITLES)await p.evaluate(require('./titles.cjs'),(await import('../src/icons.js')).crest)
  const wanted=process.env.FRAMES?.split(' ')
  const fractions=(process.env.AT||'.025 .5 .964').split(' ').map(Number)
  const selected=sequence.filter(([name])=>!wanted||wanted.includes(name))
  const pages=+(process.env.ROWS||8),width=+(process.env.THUMB||384)
  for(let i=0;i<selected.length;i+=pages){
    const dest='artifacts/'+filename+'-'+(i/pages+1)+'.jpg'
    const raw=await p.evaluate(({shots,width,fractions})=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),height=width*9/16
      canvas.width=width*fractions.length;canvas.height=height*shots.length
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
      for(const [j,[name,from,to]] of shots.entries()){
        for(const [k,f] of fractions.entries()){
          const index=Math.min(to*40-1,Math.round((from+f*(to-from))*40))
          const frame=(qa.film.composite||qa.film.draw)(index,2)
          ctx.drawImage(frame,k*width,j*height,width,height)
          ctx.fillStyle='rgba(0,0,0,.54)';ctx.fillRect(k*width,j*height,85,16)
          ctx.font='12px Arial';ctx.fillStyle='white'
          ctx.fillText(name+' '+index,k*width+3,j*height+12)
        }
      }
      return canvas.toDataURL('image/jpeg',.92).split(',')[1]
    },{shots:selected.slice(i,i+pages),width,fractions})
    fs.writeFileSync(dest,Buffer.from(raw,'base64'))
    console.log('Saved',dest)
  }
}
