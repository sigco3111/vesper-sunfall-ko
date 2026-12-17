import {v,abs,clamp,smooth,mix,hypot,floor,cos,sin,rng,PI,TAU} from './math.js'
import {GATE,VENTS,CENTER,pathX} from './land.js'
import {RECORDS} from './journey.js'

const sites=[...VENTS,...RECORDS]

const extent=914, W=1024
const u=x=>W*(x/extent+.5)
const w=z=>W*((z-CENTER)/extent+.5)
function crystal(ctx,x,y,r,color){
  ctx.beginPath()
  ctx.moveTo(x,y-r);ctx.lineTo(x+r*.797,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.797,y);ctx.closePath()
  ctx.strokeStyle=color;ctx.lineWidth=3.5;ctx.stroke()
  ctx.fillStyle='#11262c';ctx.fill()
  ctx.fillStyle=color;ctx.fillRect(x-4,y-4,8,8)
}

// Contours, shoreline, light direction and footprints are sampled from the playable land.
export class Atlas{
  constructor(land){
    const c=this.base=document.createElement('canvas')
    c.width=c.height=W
    const ctx=c.getContext('2d')
    const map=ctx.createImageData(W,W)
    const noise=rng(333)
    for(let i=0;i<W;i++)for(let j=0;j<W;j++){
      const x=(j/W-.5)*extent,z=(i/W-.5)*extent+CENTER
      const h=land.ground(x,z),n=land.normal(x,z,.916)
      const light=clamp(n.y*.573-n.x*.481-n.z*.656,.03,1.26)
      const stripe=1.-smooth(.16,.86,abs((h+120.)%10.-5))
      const inside=smooth(460,378,hypot(x,z-CENTER))
      const landTone=[35+light*62,52+light*54,45+light*48]
      const lake=[11,39,51]
      const shade=h>0?landTone:lake
      let k=(i*W+j)*4
      for(let ch=0;ch<3;ch++){
        let tint=shade[ch]+(h>0?stripe*14.+clamp(h/184.)*36.:0)+(1.-smooth(.164,1.926,abs(h)))*73.+(noise()-.5)*6.
        map.data[k++]=mix([9,22,27][ch],tint,inside)
      }
      map.data[k]=255
    }
    ctx.putImageData(map,0,0)
    for(const s of land.solids){
      if(s.natural)continue
      ctx.strokeStyle='#d6c698a6';ctx.lineWidth=1.6;ctx.fillStyle='#273937bb'
      ctx.beginPath()
      if(s.circle)ctx.arc(u(s.x),w(s.z),s.rx*W/extent,0,TAU)
      else {
        ctx.save()
        ctx.translate(u(s.x),w(s.z));ctx.rotate(-s.yaw)
        ctx.rect((s.slope*(s.y-s.pivot)-s.rx)*W/extent,-s.rz*W/extent,s.rx*2*W/extent,s.rz*2*W/extent)
        ctx.restore()
      }
      ctx.stroke();ctx.fill()
    }
    ctx.lineWidth=1
    ctx.strokeStyle='#fff6d822'
    for(let i=1;i<12;i++){
      ctx.beginPath()
      ctx.moveTo(W*i/12,0);ctx.lineTo(W*i/12,W)
      ctx.moveTo(0,W*i/12);ctx.lineTo(W,W*i/12)
      ctx.stroke()
    }
    ctx.lineWidth=1.8
    ctx.strokeStyle='#d8b97b69'
    ctx.beginPath();ctx.arc(W*.5,W*.5,W*.47,0,TAU);ctx.stroke()
    ctx.strokeStyle='#f4deac96'
    ctx.beginPath()
    for(let i=1;i<=72;i++){
      const a=i*TAU/72,l=i%3===0?.454:.462
      ctx.moveTo(W*(.5+l*sin(a)),W*(.5+.0+l*cos(a)))
      ctx.lineTo(W*(.5+.47*sin(a)),W*(.5+.47*cos(a)))
    }
    ctx.stroke()
    ctx.lineWidth=3.
    ctx.setLineDash([6,7]);ctx.beginPath()
    for(let z=25;z>=-107;z-=2)ctx.lineTo(u(pathX(z)),w(z))
    ctx.stroke();ctx.setLineDash([])
  }
  draw(canvas,game,selection){
    canvas.width=canvas.height=W
    const ctx=canvas.getContext('2d')
    ctx.drawImage(this.base,0,0)
    ctx.font='600 24px Barlow, "Vesper Korean", sans-serif'
    ctx.textAlign='center'
    ctx.fillStyle='#e3d6af';ctx.fillText('북',W/2,27)
    const {s}=game
    const X=u(s.p.x),Y=w(s.p.z)
    if(!game.victory||selection>=3){
      const aim=selection<0?GATE:sites[selection]
      ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(u(aim.x),w(aim.z));ctx.strokeStyle='#ffda8fac'
      ctx.lineWidth=2.75;ctx.setLineDash([8,9]);ctx.stroke();ctx.setLineDash([])
    }
    ctx.shadowColor='#0b191e';ctx.shadowBlur=7
    const labels=[[172,390,'사프란 폭포'],[789,690,'고지대 정원'],[518,866,'물푸레 숲'],[686,231,'하늘마루'],
      [238,671,'사프란 시장'],[814,458,'오렌지 온실'],[815,565,'북쪽 부두']]
    ctx.font='500 23px Cinzel, "Vesper Korean"'
    ctx.fillStyle='#d8d3bdbf'
    for(const [x,y,label] of labels)ctx.fillText(label,x,y)
    for(let i=-1;i<sites.length;i++){
      let site=i<0?GATE:sites[i],x=u(site.x),y=w(site.z)
      const done=i<0?game.victory:i>=3?game.heard&(1<<(i-3)):game.done(i)
      const picked=i===selection,color=done?'#77e7d6':picked?'#ffe0a1':i>=3?'#edb876':'#fff8e3'
      if(picked){
        ctx.shadowColor='#f3b437';ctx.shadowBlur=24
        ctx.beginPath();ctx.arc(x,y,28,0,TAU);ctx.strokeStyle=color;ctx.lineWidth=2.37;ctx.stroke()
      }
      if(i===-1){
        ctx.beginPath();ctx.arc(x,y,17,0,TAU);ctx.lineWidth=4.51;ctx.strokeStyle=color;ctx.stroke()
      }else if(i>=3){
        ctx.lineWidth=3.6;ctx.strokeStyle=color;ctx.fillStyle='#11262c'
        ctx.beginPath();ctx.arc(x,y,13,0,TAU);ctx.fill();ctx.stroke()
        ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.fillStyle=color;ctx.fill()
      }else crystal(ctx,x,y,19,color)
      ctx.shadowBlur=5;ctx.shadowColor='#051416'
      ctx.fillStyle=color;ctx.font='600 24px Barlow, "Vesper Korean"'
      const left=i===1||i===4
      ctx.textAlign=left?'right':i<0?'center':'left'
      ctx.fillText(i<0?'태양의 성소':site.koName,x+(left?-31:i<0?0:32),y+(i<0?-33:i===0?-24:9))
    }
    ctx.save()
    ctx.translate(X,Y);ctx.rotate(s.yaw)
    ctx.strokeStyle='#0e2026';ctx.lineWidth=6;ctx.fillStyle='#89ffff'
    ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(-13,15);ctx.lineTo(0,9);ctx.lineTo(13,15);ctx.closePath()
    ctx.stroke();ctx.fill()
    ctx.restore()
  }
  clicked(event,canvas){
    const rect=canvas.getBoundingClientRect()
    const x=(event.clientX-rect.left)/rect.width*W,y=(event.clientY-rect.top)/rect.height*W
    let best=45,index=null
    for(let i=-1;i<sites.length;i++){
      const site=i<0?GATE:sites[i]
      const dist=hypot((x-u(site.x))*.89,y-w(site.z))
      if(dist<best){best=dist;index=i}
    }
    return index
  }
}
