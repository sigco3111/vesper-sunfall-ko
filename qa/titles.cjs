// A motion title in game type, using the HUD's original insignia.
module.exports=async function titles(crest){
 const img=new Image()
 const svg=crest.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" ').replaceAll('currentColor','#f5d59b')
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 await Promise.all([img.decode(),document.fonts.load('500 172px Cinzel'),document.fonts.load('600 29px Barlow'),document.fonts.load('500 32px Barlow')])
 const S=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const dest=document.createElement('canvas')
 dest.width=1920;dest.height=1080
 const ctx=dest.getContext('2d',{alpha:false})
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 const dark=ctx.createLinearGradient(0,0,0,1080)
 for(const [offset,val] of [[0,.32],[.172,.45],[.331,.86],[.451,.902],[.627,.084],[.778,.105],[.943,.901],[1,.95]])dark.addColorStop(offset,'rgba(3,13,22,'+val+')')
 const gold=ctx.createLinearGradient(0,261,0,432)
 gold.addColorStop(0,'#ddb676');gold.addColorStop(.28,'#ffedc1')
 gold.addColorStop(.65,'#fff9e4');gold.addColorStop(1,'#d39a5b')
 const draw=(font,space,text,y,fill,alpha)=>{
   ctx.globalAlpha=alpha;ctx.fillStyle=fill
   ctx.font=font;ctx.letterSpacing=space+'px'
   ctx.textAlign='center';ctx.fillText(text,960+space/2,y)
 }
 const fade=(alpha,color='#000')=>{
   ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(0,0,1920,1080)
 }
 qa.film.composite=(i,warm)=>{
   const frame=qa.film.draw(i,warm)
   ctx.drawImage(frame,0,0,1920,1080)
   ctx.save()
   if(i<36)fade(1-S(i/36))
   const t=(i-3560)/60
   if(t>-.236&&t<.27)fade(.71*(1-S(Math.abs(t)/.24)),'#ffefcd')
   if(t>=0){
     const visible=S(t/.735)
     fade(visible,dark)
     ctx.shadowBlur=17;ctx.shadowColor='#15110ada';ctx.shadowOffsetY=4
     ctx.globalAlpha=visible
     ctx.drawImage(img,884,76,152,152)
     draw('500 172px Cinzel',32+7.3*S(t/4.3),'VESPER',403+15*(1-visible),gold,visible)
     draw('600 29px Barlow',10.4,'MECHANICAL BEAST RIDER',484,'#f2d295',S((t-.24)/.781))
     draw('500 36px Barlow',2.3,'vesper-sunfall.lazypers.chatgpt.site',1001,'#fff4d8',S((t-.68)/.52))
   }
   if(i>=3798)fade(S((i-3798)/40))
   ctx.restore()
   return dest
 }
}
