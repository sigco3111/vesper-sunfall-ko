// The final wordmark is transparent for its entire duration. It floats over
// the aurora while the same shot of the rider continues underneath it.
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await b.newPage()
   await p.goto(pathToFileURL(path.resolve('vendor/CINZEL-LICENSE.txt')).href)
   const crest=(await import('../../src/icons.js')).crest
   const font=file=>'url(data:font/woff2;base64,'+fs.readFileSync('vendor/'+file+'.woff2').toString('base64')+')'
   await p.evaluate(async({crest,serif,sans})=>{
      const img=new Image()
      const svg=crest.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" ').replaceAll('currentColor','#fff1bd')
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
      const cinzel=new FontFace('Cinzel',serif,{weight:'500'})
      const barlow=new FontFace('Barlow',sans,{weight:'600'})
      document.fonts.add(cinzel);document.fonts.add(barlow)
      await Promise.all([img.decode(),cinzel.load(),barlow.load()])
      const c=document.createElement('canvas')
      const w=c.width=2400,h=c.height=860,center=w/2
      const ctx=c.getContext('2d',{willReadFrequently:true})
      const S=t=>{const a=Math.min(1,Math.max(0,t));return a*a*(3-2*a)}
      const line=(x1,x2,y,dir=1)=>{
        const gold=ctx.createLinearGradient(x1,y,x2,y)
        gold.addColorStop(0,'#ffd28300');gold.addColorStop(.876,'#ffdd8eb7')
        gold.addColorStop(1,'#fff3bcf9')
        ctx.strokeStyle=gold;ctx.lineWidth=1.78
        ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.stroke()
        ctx.fillStyle='#ffdfa1'
        ctx.beginPath();ctx.moveTo(x2-8*dir,y);ctx.lineTo(x2,y-4)
        ctx.lineTo(x2+12*dir,y);ctx.lineTo(x2,y+4);ctx.fill()
      }
      const letters=(text,font,spacing,fill,level,y)=>{
         ctx.save()
         ctx.globalAlpha=level
         ctx.font=font;ctx.fillStyle=fill
         ctx.letterSpacing=spacing+'px'
         ctx.textAlign='center';ctx.textBaseline='alphabetic'
         const bounds=ctx.measureText(text)
         const x=center+(bounds.actualBoundingBoxLeft-bounds.actualBoundingBoxRight)/2
         ctx.shadowColor='rgba(2,11,29,.95)';ctx.shadowBlur=25;ctx.shadowOffsetY=4
         ctx.fillText(text,x,y)
         ctx.shadowColor='rgba(13,21,40,.84)';ctx.shadowBlur=8;ctx.shadowOffsetY=3.1
         ctx.fillText(text,x,y)
         ctx.restore()
      }
      window.art=(frame,design)=>{
        ctx.clearRect(0,0,w,h)
        const time=frame/60-76.2
        const fade=S((time-.49)/1.009)
        const written=S((time-.91)/.859)
        const crest=S((time-.064)/.972)
        const t=S((time-.186)/3.991)
        const etched=design===4,tall=design===2||etched,spare=design===3
        const baseline=(spare?563:tall?582:538)+13*(1-fade)
        const size=spare?292:etched?251:tall?231:255
        const tracking=(spare?76:tall?57:59)+t*12
        const gold=ctx.createLinearGradient(0,baseline-size*.749,0,baseline+9)
        gold.addColorStop(0,'#f6cb8d')
        gold.addColorStop(.26,'#fff4c9')
        gold.addColorStop(.517,'#fffff1')
        gold.addColorStop(.744,'#ffedbe')
        gold.addColorStop(1,'#e4ac65')
        if(tall){
          ctx.save()
          ctx.globalAlpha=crest
          ctx.shadowColor='#07112f';ctx.shadowBlur=24
          const sz=(etched?171:178)+5*t
          ctx.drawImage(img,center-sz/2,baseline-(etched?425:416),sz,sz)
          ctx.restore()
        }
        letters('VESPER','500 '+size+'px Cinzel',tracking,gold,fade,baseline)
        if(!spare){
          const y=baseline+97+15*(1-written)
          letters('MECHANICAL BEAST RIDER',etched?'600 48px Barlow':'600 45.25px Barlow',14.1+2.4*t,'#fff0c4',written,y)
          if(!tall||etched){
            ctx.save()
            ctx.globalAlpha=written
            ctx.shadowColor='#021427';ctx.shadowBlur=13
            for(let dir of [1,-1])line(center-dir*(602+164*written),center-dir*((etched?479:458)+t*31),y-16,dir)
            ctx.restore()
          }
        }
        return c.toDataURL('image/png').split(',')[1]
      }
   },{crest,serif:font('cinzel'),sans:font('barlow')})
   const dir=path.join('artifacts','wordmark')
   fs.mkdirSync(dir,{recursive:true})
   const proof=process.argv[2]==='proof'
   const save=async(n,d,out)=>{
     const content=await p.evaluate(([n,d])=>window.art(n,d),[n,d])
     fs.writeFileSync(path.join(dir,out+'.png'),Buffer.from(content,'base64'))
   }
   if(proof){
     for(let i=1;i<=4;i++)await save(4770,i,'try'+i)
     for(const i of [4588,4611,4635,4667,4700])await save(i,4,'look'+i)
   }else{
     const n=+(process.argv[2]||4)
     for(let i=4572;i<4800;i++)await save(i,n,'mark-'+i)
   }
   console.log(proof?'4 wordmark proofs':'228 motion title frames')
 }finally{await b.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
