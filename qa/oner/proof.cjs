const fs=require('node:fs')
const {guide,scene}=require('./scene.cjs')
module.exports=async({p,filename})=>{
 await scene(p,{q:+(process.env.QUALITY||2)})
 const make=guide()
 const looks=(process.env.LOOKS||'1').split(' ').map(Number)
 const rows=+(process.env.ROWS||6)
 const width=+(process.env.THUMB||352)
 let times=process.env.TIMES?.split(' ').map(Number)||[]
 const cols=looks.length>1?looks.length:+(process.env.COLS||4)
 if(!times.length){
   const start=+(process.env.FROM||0),step=+(process.env.INTERVAL||1),end=+(process.env.TO||80)
   for(let i=start;i<end+1e-5;i+=step)times.push(i)
 }
 const list=times.flatMap(t=>looks.map(g=>[t,make(t),g]))
 const opts={width,cols,warm:+(process.env.WARM||3),clean:!!process.env.CLEAN}
 for(let i=0;i<list.length;i+=cols*rows){
   const file='artifacts/'+filename+'-'+(1+i/(cols*rows))+'.jpg'
   const raw=await p.evaluate(({width,cols,items,warm,clean})=>{
     const dest=document.createElement('canvas'),ctx=dest.getContext('2d')
     const height=width*9/16
     dest.width=width*cols;dest.height=height*Math.ceil(items.length/cols)
     ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
     for(const [idx,[time,pose,g]] of items.entries()){
       const x=(idx%cols)*width,y=Math.floor(idx/cols)*height
       const frame=qa.shot.draw(pose,g,warm)
       ctx.drawImage(frame,x,y,width,height)
       if(!clean){
         ctx.fillStyle='rgba(0,0,0,.56)';ctx.fillRect(x,y,43,15)
         ctx.fillStyle='#fff';ctx.font='11px monospace'
         ctx.fillText(time.toFixed(2),x+3,y+11)
       }
     }
     return dest.toDataURL('image/jpeg',.955).split(',')[1]
   },{...opts,items:list.slice(i,i+cols*rows)})
   fs.writeFileSync(file,Buffer.from(raw,'base64'))
   console.log('Saved',file)
 }
}
