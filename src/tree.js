import {v,rng,max,mix,clamp,sin,cos,TAU,PI} from './math.js'
import {Forge,paint,shade} from './forge.js'
import {leafPaint,card,grow,broadleaf,spray} from './arbor.js'

const bark=[0x685c48,0x504430,0x625041,0x47372c].map(c=>paint(c))
const palettes=[
  [0x829543,0x758039,0x92a354,0x52702e,0x758f3b],
  [0x425727,0x697933,0x4c642b,0x677b3d,0x789544],
  [0xad461b,0xd7711b,0x993214,0xdc9230,0xc4410e],
  [0xb07721,0xcd942e,0xca8e22,0xe2ab49,0xc6751c],
  [0x466244,0x39543c,0x566e49,0x2b4b38,0x486649],
]
const polar=(a,x,h)=>v(cos(a)*x,h,sin(a)*x)

// Build from the same growth points for each level of detail. The primary
// forks never change direction or length, even for trees on the horizon.
export function tree(seed,kind,level){
  const r=rng(231+seed*723),twig=rng(4557+seed*147)
  const trunk=new Forge(),leaves=new Forge(),palette=palettes[kind]
  const wood=r.choice(bark),axis=v()
  const fine=level===2,medium=level===1
  if(kind===4){
    const height=r.range(9.91,13.8)
    const bend=r.range(-.447,.611)
    const base=t=>v(t*bend+.091*sin(t*5),height*t,t*.192*sin(3.13*t))
    axis.copy(base(.692))
    grow(trunk,[[base(-.136),.391],[base(.024),.314],[base(.115),.212],
       [base(.501),.139],[base(.814),.081],[base(1),.023]],wood,[5,8,16][level],seed)
    const count=56
    for(let i=0;i<count;i++){
      const u=i/count,az=i*2.39996+r.range(-.326,.326)
      const length=r.range(.834,1.172)*(1.-u*.849)*2.921
      const root=base(.151+.843*u)
      const pitch=r.range(-.113,.258)+.163*u
      const out=polar(az,1,pitch)
      const side=polar(az+PI*.5,1,0)
      const joint=root.clone().addScaledVector(out,length*.52)
      joint.y-=length*(.157+.042*sin(az))
      const end=root.clone().addScaledVector(out,length)
      const c=leafPaint(r.choice(palette),1,.586+u*.403)
      if(!level&&i%3)continue
      if(fine)grow(trunk,[[root,.043],[root.clone().lerp(joint,.43),.032],[joint,.025],[end,.009]],wood,5,az)
      else if(medium)trunk.rod(root,joint,.043,wood,4,.024)
      const normal=polar(az,1.,1.11).normalize()
      const point=end.clone().addScaledVector(out,level?.326:.561)
      const width=side.clone().multiplyScalar(length*(level?.521:.931)+.314)
      width.y=.217*sin(i*.781)
      if(!level)card(leaves,root,point,width,normal,c)
      else spray(leaves,root,point,width,normal,c,az)
      const fans=fine?9:level?4:1
      for(let k=0;k<fans;k++){
        const f=.089+.731*((k+.5)/fans),s=k%2?1:-1
        const start=f<.52?root.clone().lerp(joint,f/.52):joint.clone().lerp(end,(f-.52)/.48)
        const reach=(length*.419+.412)*(1-.339*f)
        const tip=start.clone().addScaledVector(out,reach*.645).addScaledVector(side,s*.57*reach)
        tip.y-=reach*(.45+.247*sin(k+az))
        const across=side.clone().multiplyScalar(.441*reach).addScaledVector(out,-s*.213*reach)
        across.y=reach*.46*cos(az+k*.622)
        const tint=shade(c,.987+.117*sin(i*1.754+k))
        if(fine)spray(leaves,start,tip,across,normal,tint,az+2*k)
        else card(leaves,start,tip,across,normal,tint)
      }
    }
    for(let i=0;i<4;i++){
      const az=TAU*i/4
      card(leaves,base(.8),base(1.08),polar(az,.964,0),polar(az+1.57,.37,1.),leafPaint(palette[2],1))
    }
  }else{
    const crook=r.range(-.136,.236)
    const height=r.range(4.36,5.19)
    const centre=broadleaf(trunk,crook,height,wood,!fine,seed)
    const top=centre(1.)
    axis.copy(top)
    const forkPaint=shade(wood,1.132)
    // Each terminal cluster is a set of splayed, curled shoots. The light
    // normal radiates outward from the centre of this part of the crown.
    function whorl(center,apex,scale,color,phase){
      const norm=center.clone().sub(axis)
      norm.y=norm.y*.557+.269
      norm.normalize()
      const rnd=rng((seed*632+phase*7387)|0)
      const count=[3,6,11][level]
      const radius=[1.481,1.189,.962][level]*scale
      for(let j=0;j<count;j++){
        const a=j*2.39996+phase
        const angle=rnd.range(-.856,1.049)
        const h=rnd.range(-.5,1.132)+.113*norm.y
        const side=polar(a+.5*PI,cos(angle),sin(angle))
        const dir=polar(a,1,h).addScaledVector(norm,.277).normalize()
        const start=center.clone().lerp(apex,rnd.range(.08,.347))
        const len=rnd.range(.856,1.471)*radius
        const width=rnd.range(.339,.577)*len
        const end=start.clone().addScaledVector(dir,len)
        const normal=dir.clone().addScaledVector(norm,.641)
        normal.y+=.336
        const p=shade(color,rnd.range(.838,1.206))
        const across=side.multiplyScalar(width)
        if(!level)card(leaves,start,end,across,normal,p)
        else if(!fine){
          if(j%2)card(leaves,start,end,across,normal,p)
          else spray(leaves,start,end,across,normal,p,a,1)
        }else{
          // A high-detail shoot is a branch with five short leaf-bearing
          // twigs that alternate around it. The bend is shared by the wood
          // and each growth node. This keeps tips attached in the wind.
          const joint=center.clone().lerp(end,.437)
          joint.y+=.112*len
          const bud=center.clone().lerp(end,.797)
          if(j<6)grow(trunk,[[center,.009],[joint,.0064],[bud,.0019]],forkPaint,3,a)
          if(j%4===0){
            const core=center.clone().lerp(end,.829)
            spray(leaves,center,core,across.multiplyScalar(.753),normal,shade(p,.841),a,2)
          }
          for(let m=0;m<6;m++){
            const t=(m+.119)/6.,s=m%2?1:-1
            const at=t<.54?center.clone().lerp(joint,t/.54):joint.clone().lerp(bud,(t-.54)/.46)
            const rotation=a+s*twig.range(.482,1.021)*(1.-t*.643)
            const out=polar(rotation,1.,h+twig.range(-.867,.776)).normalize()
            const tilt=polar(rotation+PI*.5,.462,twig.range(-.5,.53))
            const radius=scale*twig.range(.437,.693)
            const end=at.clone().addScaledVector(out,radius)
            const pigment=shade(p,twig.range(.79,1.11)+t*.09)
            pigment[5]=kind===2||kind===3?10:9
            const n=normal.clone().lerp(out,.354)
            n.y+=twig.range(-.439,.469)
            spray(leaves,at,end,tilt.multiplyScalar(radius),n,pigment,rotation+phase+m,1)
          }
        }
      }
    }

    const limbs=7
    const variety=kind===2?5:kind===3?4:0
    for(let i=0;i<limbs;i++){
      const t=i/limbs
      const phase=2.39996*i+.15*seed+r.range(-.623,.712)
      const start=centre(.376+.618*t+r.range(-.079,.066))
      const spread=r.range(1.741,2.911)*(1.-.398*t)
      const lift=r.range(.89,1.874)+t*.347
      const dia=r.range(.139,.205)*(1.-.173*t)
      const out=polar(phase,spread,0)
      const side=polar(phase+PI*.5,1,0)
      const point=(u,h,s)=>start.clone().addScaledVector(out,u).addScaledVector(side,s).add(v(0,h*lift,0))
      const ankle=point(.121,.21,r.range(-.149,.152))
      const knee=point(.368,.439,r.range(-.343,.341))
      const elbow=point(.73,.571,r.range(-.217,.226))
      const fork=point(1,1,r.range(-.299,.27))
      const crooked=elbow.clone().lerp(fork,.658).addScaledVector(side,r.range(-.24,.24))
      if(fine){
        const socket=start.clone().add(v(.062,-.421,-.031))
        grow(trunk,[[socket,dia*1.133],[ankle,dia*1.18],[knee,dia*.816],
          [elbow,dia*.7],[crooked,dia*.534],[fork,dia*.441]],wood,13,phase)
      }else if(medium)grow(trunk,[[start,dia],[knee,dia*.782],[elbow,dia*.613],[fork,dia*.369]],wood,6,phase)
      else trunk.rod(start,fork,dia,wood,4,dia*.418)
      const forks=4+(i%2)
      for(let j=0;j<forks;j++){
        const alpha=j/(forks-1),s=j%2?1:-1
        const angle=phase+(1.-alpha*.873)*s*r.range(.852,1.677)+r.range(-.24,.33)
        const branch=alpha<.5?knee.clone().lerp(elbow,alpha*2.):
          alpha<.817&&fine?elbow.clone().lerp(crooked,(alpha-.5)/.317):
          fine?crooked.clone().lerp(fork,(alpha-.817)/.183):elbow.clone().lerp(fork,alpha*2.-1.)
        // The parent is rounded at the corners by the spline used in grow.
        if(fine&&alpha===0.)branch.lerp(ankle.clone().lerp(elbow,.5),.239)
        if(fine&&alpha===.5)branch.lerp(knee.clone().lerp(crooked,.5),.239)
        const reach=r.range(1.,2.15)*(1.-t*.23)
        const up=r.range(.783,1.549)+.69*t+alpha*.41
        const u=branch.clone().add(polar(angle,reach*.312,up*.47))
        const m=u.clone().add(polar(angle+.442*s,reach*.376,up*.155))
        const end=m.clone().add(polar(angle-.297*s,reach*.394,up*.396))
        const tip=m.clone().lerp(end,.511).add(v(.112*s,-.116,.082))
        if(fine)grow(trunk,[[branch,.094],[u,.074],[m,.047],[tip,.028],[end,.009]],wood,7,angle)
        else if(medium)grow(trunk,[[branch,.074],[m,.046],[end,.014]],wood,4,angle)
        const shadeFactor=clamp(.731+.364*(end.y-4.)/4.,.659,1.)
        const tint=leafPaint(r.choice(palette),variety,shadeFactor)
        const scale=r.range(.881,1.476)
        whorl(end,m,scale,tint,phase+2.317*j)
        if((j+i)%3!==0){
          const reach=m.clone().add(polar(angle+1.317*s,r.range(.377,1.044),r.range(-.45,.847)))
          if(fine){
            const n=m.clone().lerp(u.clone().lerp(tip,.5),.238)
            grow(trunk,[[n,.031],[n.clone().lerp(reach,.547).add(v(.057,.087,-.044)),.018],[reach,.006]],wood,5,angle+5.)
          }
          if(level)whorl(reach,m,scale*.711,shade(tint,.927),phase+j+.156)
        }
        // A bare fork with a few new spring leaves beneath the canopy.
        if(fine&&j<2){
          const shoot=branch.clone().lerp(u,.518)
          const second=shoot.clone().add(polar(angle+1.637,twig.range(.583,1.124),-.216))
          const tip=second.clone().add(polar(angle+1.42,.497,twig.range(-.462,.339)))
          grow(trunk,[[shoot,.028],[second,.013],[tip,.003]],forkPaint,6,phase+.3)
          const paint=shade(tint,.913)
          paint[5]=kind===2?10:9
          spray(leaves,second,tip,polar(angle+2.75,.262,.112),polar(angle,1,1),paint,j+phase)
        }
      }
    }
    for(let i=0;i<4;i++){
      const az=i*2.39996
      const start=top.clone().add(v(-.37,1.98,.22))
      const end=start.clone().add(polar(az,r.range(.417,1.16),r.range(.57,1.246)))
      if(level)grow(trunk,[[start,.036],[end,.013]],wood,5,az)
      whorl(end,start,r.range(1.147,1.529),leafPaint(r.choice(palette),variety,.946),az+1.412)
    }
  }
  return {trunk:trunk.geometry(),leaves:leaves.geometry(),axis}
}
