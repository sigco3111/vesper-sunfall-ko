import {v,quat,cos,sin,TAU,HALF,PI,rng,clamp,mix,sq,floor,min,max,abs,noise} from './math.js'
import {Forge,paint,metal,shade,tint} from './forge.js'
import {basalt,grit,jade,stone,limestone,chalk,night,dark,iron,rust,bronze,brass,moss,zinc,glaze,coolTrace,goldTrace,batch,stripeRing} from './masonry.js'

const deep=paint(0x172423,.04,.91,0,.562)
const copper=metal(0x4b6557,.47,.68)
const bronzePatina=metal(0x735433,.39,.71)
const columns=[limestone,shade(grit,1.18),shade(stone,.813),stone,shade(limestone,.82)]
const mirrors=[0x32494b,0x1a2c2d,0x3c5147,0x4d645c,0x3f4f55,0x59675f].map(c=>metal(c,.253,.57))
const both=[-1,1]

function lancet(g,r,width,y0,y1,z,p,detail,fracture){
  // Pairs of curved spandrels end below a copper pointed arch. The lower
  // connection to the lintel is kept even when part of a span has fallen.
  const y=y1-min(width*1.47,(y1-y0)*.483)
  const rise=y1-y
  for(let s of both){
    const half=fracture&&s<0
    const foot=width*.19
    const height=y-y0
    g.box(s*width,(y+y0)*.5,z,foot,height,.604,p)
    g.box(s*(width-.084),y0+height*.417,z+.341,foot*.558,height*.832,.193,copper)
    if(detail)g.box(s*width,y0+height*.583,z+.459,.062,height*.691,.083,bronze)
    for(let i=0;i<5;i++){
      if(half&&i>1)break
      const A=i/5,B=A+.2
      const point=(f,u)=>v(width*s*(1.-f*f+u),y+rise*f,z)
      const a=point(A,-.11),b=point(B,-.11)
      const c=point(B,.083),d=point(A,.083)
      const off=v(0,0,.312)
      const tone=shade(p,r.range(.91,1.099))
      g.quad(a,b,c,d,tone)
      g.quad(a,b,b.clone().add(off),a.clone().add(off),shade(grit,.87))
      g.quad(d,c,c.clone().add(off),d.clone().add(off),grit)
      g.quad(a.add(off),b.add(off),c.add(off),d.add(off),tone)
      if(detail)g.beam(a,b,.132,.117,bronze)
    }
    if(!half){
      g.box(s*width,y,z+.314,foot*1.248,.722,.768,r()<.362?patinaOrnament():grit)
      if(detail){
        g.rod([s*width,y,z+.663],[s*width,y,z+.801],.139,brass,8)
        g.beam([s*width,y-.366,z+.549],[s*width,y-1.28,z+.274],.193,.216,copper)
      }
    }
  }
  function patinaOrnament(){return r()<.169?bronze:copper}
  if(!fracture){
    g.at([0,y1-.099,z+.128],[0,0,PI*.25],()=>g.box(0,0,0,.769,.769,.628,bronze,detail?.115:0))
    if(detail)g.rod([0,y1,z+.382],[0,y1,z+.55],.246,iron,8,.178)
  }
}

function facade(g,r,k,w,d,H,c,near,destroyed,light){
  const width=w*.822,face=d-.679
  const levels=max(1,floor(H/(near?4.52:6.862)))
  const bays=2*max(1,floor(width/(near?1.816:2.316)))
  const step=H/levels
  const run=width*2/bays
  const weather=r.range(.013,.191)+(destroyed?.279:.0)
  const count=width>7.11?3:1
  const division=width/count
  for(let j=0;j<=bays;j++){
    const x=run*j-width
    const h=H*(destroyed&&r()>.516?r.range(.634,.919):1.)
    g.box(x,h*.5,face,.16,h,.45,j===bays*.5?bronze:copper)
    if(j===bays)break
    for(let i=0;i<levels;i++){
      const lo=i*step,hi=lo+step
      const strip=h-lo>1
      const broken=weather+sq(i/levels)*.121>r()
      const tint=r.choice(mirrors)
      if(!broken||!near){
        const gl=glaze(tint,r()<.098)
        g.quad([x,lo+.31,face],[x+run,lo+.31,face],[x+run,hi-.293,face],[x,hi-.293,face],gl)
      }else if(strip){
        const m=r.range(.191,.751),a=r.range(.114,.428)*run
        g.tri([x,lo+.31,face],[x+a,lo+.31,face],[x,lo+step*m,face],copper)
        g.tri([x+run,hi-.293,face],[x+a,hi-.293,face],[x+run,hi-step*m,face],shade(iron,.84))
      }
      if(near&&strip&&r()>.656){
        g.box(x+.5*run,lo+.75*step,face+.079,run-.107,.128,.17,bronzePatina)
        if(r()<.294)g.box(x+.5*run,lo+.713*step,face+.162,run*.47,.063,.094,light)
      }
    }
  }
  for(let i=0;i<levels;i++){
    const lo=i*step
    g.box(0,lo,face-.61,width*1.975,.639,1.726,i%3?grit:copper)
    if(i%2===k%2&&!destroyed){
      g.box(0,lo+.212,face+.179,width*1.916,.14,.227,bronze)
    }
  }
  for(let i=0;i<count;i++){
    const mid=division*(i*2+1-count)
    g.at([mid,0,0],null,()=>lancet(g,r,division,0,H-.698,face+.474,c,near,destroyed&&r()>.37))
  }
  // Slender fins break the continuous vertical reflection. Exposed tips
  // and an occasional cable mark the places where glazing was lost.
  for(let s of both){
    const x=w*.92*s
    const top=H*(destroyed?r.range(.721,1.07):.991)
    const span=w*.0946
    g.at([x,0,face-.087],[-HALF,0,0],()=>{
      g.loft([[0,0,0,span,.958],[top*.557,.017,0,span*.897,.824],
              [top-.461,-s*.21,0,span*.755,.482],[top,-s*.271,.124,.213,.242]],c)
    })
    if(near){
      g.box(x,top*.297,face+.883,.167,top*.524,.191,copper)
      if(top<H*.912){
        let a=v(x,top+.147,face+.21)
        for(let j=1;j<7;j++){
          const u=j/6,pt=v(x*(1.-u*1.34),top-3.36*sin(u*PI)+u*(H-top),face+u+.34)
          g.rod(a,pt,.052,j===1?bronze:iron,5)
          a=pt
        }
      }
    }
  }
}

function register(g,r,origin,orientation,land,w,d,h,c,light,damage,near){
  const bell=min(w,d)*.823
  const height=bell*2.57
  const A=v(0,h,0)
  // The high resonator is bolted to two tall, backward-raked horns.
  g.at(A,null,()=>{
    for(let s of both){
      const broken=damage&&s===1
      const top=height*(broken?.514:1.)
      const fw=w*.237
      g.at([s*w*.712,0,0],[-HALF,0,0],()=>{
        g.loft([[-.373,0,0,fw,d*.857],[top*.322,s*.079,.0,fw*.861,d*.701],
          [top*.783,-s*.248,d*.173,fw*.687,d*.386],
          [top,-s*.299,d*.366,fw*.316,d*.119]],c)
      })
      g.box(s*w*.92,top*.204,0,.155,top*.342,d*.617,copper)
      const post=v(s*w*.712,h,0).applyQuaternion(orientation).add(origin)
      land.addBox(post.x,post.z,fw,d*.475,post.y+top,post.y,'Belfry',Math.atan2(2*orientation.y*orientation.w,1-2*orientation.y*orientation.y))
      const edge=v(s*w*.71,top,-d*.333)
      if(!broken){
        g.rod(edge,edge.clone().add(v(-.08,top*.389,.76)),.221,bronze,8,.036)
      }else if(near){
        for(let k=0;k<4;k++){
          const point=edge.clone().add(v(r.range(-.63,.72),r.range(.47,2.39),r.range(-1.61,1.16)))
          g.rod(edge.clone().add(v(.0,-2.,.06)),point,.069,rust,5)
        }
      }
      if(near)for(let j=0;j<4;j++){
        const u=.193+j*.087
        const end=v(s*(w*.69-.114),top*u*1.814,d*(.736-.594*u))
        g.beam([s*w*(.73-.051*j),.719,d*.833],end,.116,.152,j===0?bronze:copper)
      }
    }
    if(!damage){
      const mid=height*.563
      const start=v(-w*.727,h+mid,.0).applyQuaternion(orientation).add(origin)
      const end=v(w*.727,h+mid,.0).applyQuaternion(orientation).add(origin)
      land.addRail(start,end,bell*.148)
      g.rod([-w*.943,mid,.0],[w*.943,mid,.0],bell*.164,copper,12)
      g.at([0,mid,0],[.13,.056,0],()=>{
        g.ring(0,0,0,bell*.839,bell*.658,.71,bronzePatina,28)
        g.ring(0,0,.388,bell*.801,bell*.746,.109,brass,28)
        g.ring(0,0,.421,bell*.719,bell*.682,.087,light,28)
        g.rod([0,-bell*.696,0],[0,bell*.704,0],.204,jade,8)
        for(let i=0;i<10;i++)g.at([0,0,0],[0,0,i*TAU/10],()=>g.box(0,bell*.761,0,.242,.315,1.26,jade))
        g.orb(0,0,0,.516,.719,.511,light,10,5)
      })
    }
  })
}

export function belfry(e,land,env,x,z,size,h,seed,remote=false){
  const r=rng(78147+seed*13)
  const g=new Forge()
  const first=land.solids.length
  const base=max(-4,land.ground(x,z))
  const origin=v(x,base,z)
  const yaw=r.range(-.587,.628)
  const orientation=quat(0,yaw,0)
  const count=h>65?4:h>41?3:2
  const brassSeed=r.choice([goldTrace,coolTrace])
  const block=r.choice(columns)
  const course=r.range(.748,1.033)
  const spread=1.232*size
  const near=!remote
  const damage=seed%3!==1
  const arm=r.sign()
  let previous=0
  g.at(origin,orientation,()=>{
    for(let k=0;k<count;k++){
      const t=k/(count-1)
      const height=k===count-1?h:h*((k+1)/count+r.range(-.044,.067))
      const w=spread-(count-1)*min(3.084,spread*.449/(count-1))*t
      const d=spread*course*(1.-.42*t)
      const center=t*arm*size*.129
      const start=k?previous:-17.
      const H=height-start
      const top=(k===count-1)
      const tone=shade(block,r.range(.911,1.129))
      const at=v(center,start,0).applyQuaternion(orientation).add(origin)
      land.addBox(at.x,at.z,w+.061,d+.061,base+height,base+start,'Belfry',yaw)
      g.at([center,start,0],null,()=>{
        g.box(0,H*.5,0,2*w-2.811,H,2*d-2.688,deep)
        if(!k){
          g.box(0,8.61,0,1.912*w,17.211,1.912*d,basalt)
          g.box(0,17.16,0,w*2.019,.767,d*2.02,stone)
        }
        const y=k?0:17.021
        const stop=H-.317
        for(let i=0;i<4;i++){
          const b=i%2?w:d,a=i%2?d:w
          g.at([0,y,0],[0,HALF*i,0],()=>{
            facade(g,r,k,a,b,stop-y,tone,near,(top&&damage)||i===k&&k===1,brassSeed)
          })
          const valid=(i!==1&&i!==2)||!top
          if(valid&&(!remote||r()>.57)){
            const n=v(sin(i*HALF),.11,cos(i*HALF))
            const side=v(n.z,0,-n.x)
            for(let j=0;j<4;j++){
              const point=v(center,height+.07,0).addScaledVector(n,b+.478).addScaledVector(side,r.range(-.933,.938)*a)
              point.y=height+.021
              env.plants.push([point.applyQuaternion(orientation).add(origin),n.clone().applyQuaternion(orientation),
                r.range(.68,1.77),r()<.61?1:0])
            }
          }
        }
        g.box(0,H-.417,0,w*2+.969,.819,d*2+.968,grit,.099)
        g.box(0,H-.926,0,w*2+.353,.267,d*2+.371,copper)
        g.box(0,H-.719,0,w*2+1.073,.172,d*2+1.077,bronzePatina)
        if(near){
          g.box(0,H+.013,0,w*1.981,.059,d*1.991,k%2?stone:moss)
          for(let s of both)for(let a of both){
            const span=w*r.range(.169,.473)
            g.box(s*(w-span*.5),H-.226,a*(d+.413),span,.726,.81,tone,.079)
            g.box(s*(w-.217),H-.441,a*d,.428,1.91,.527,jade)
          }
        }
      })
      if(top){
        const tip=v(center,0,0).applyQuaternion(orientation).add(origin)
        g.at([center,0,0],null,()=>{
          register(g,r,tip,orientation,land,w,d,h,tone,brassSeed,damage,near)
        })
        env.garden(tip.x,tip.y+h+.077,tip.z,w*.606,d*.731)
      }
      previous=height
    }
  })
  land.cladding(first,batch(e,g,'Bell house '+seed))
}
