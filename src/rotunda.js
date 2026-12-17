import {v,rng,clamp,cos,sin,TAU,HALF,floor,max,min,noise,mix} from './math.js'
import {Forge,shade,metal,paint} from './forge.js'
import {limestone,stone,grit,basalt,jade,bronze,iron,rust,moss,brass,glaze,coolTrace,goldTrace,stripeRing,batch} from './masonry.js'

// The high gardens started life as lens foundries. The exposed ribs, panes
// and old service rails get progressively more fragmented towards the roof.
const panes=[metal(0x244748,.21,.62),metal(0x476862,.27,.46),metal(0x283936,.23,.39),
  metal(0x18333a,.219,.576),metal(0x4d605e,.323,.646)]
const patina=metal(0x356059,.552,.598),tile=metal(0x406660,.407,.42)
const recess=paint(0x131d1d,.183,.87,0,.637)
const radial=(a,h,d)=>v(sin(a)*d,h,cos(a)*d)
const arc=(g,r,h,depth,band,a,b,mat,n=3)=>{
  stripeRing(g,0,h,0,r,r-depth,band,mat,n,[HALF-b,HALF-a])
  const lo=h-band*.5,hi=h+band*.5
  const end=shade(mat,.77)
  for(let t of [a,b])g.quad(radial(t,lo,r-depth),radial(t,lo,r),radial(t,hi,r),radial(t,hi,r-depth),end)
}

function atrium(g,r,a,b,z,y,h,br,burn,remote){
  const d=z*cos((b-a)*.5),w=z*sin((b-a)*.5)
  const t=(a+b)*.5
  const intact=br>r()
  const broken=!intact&&r()>.35
  const stonework=r()<.27?basalt:patina
  const painted=r.choice(panes)
  const lit=r()<.109&&!broken
  const surface=glaze(painted,lit)
  // Inset windows sit behind the retaining channel, one full-width
  // transom and two differently weathered casements.
  g.at([0,y,0],[0,t,0],()=>{
    const canopy=h*.815,base=r()>.77?h*.134:.44
    if(intact)g.quad([-w,base,d],[w,base,d],[w,h-.093,d],[-w,h-.093,d],surface)
    else if(broken){
      const x0=w*r.range(-.74,.69)
      const hh=h*r.range(.23,.64)
      g.quad([-w,base,d],[w,base,d],[w,hh,d],[x0,hh+.14,d],painted)
      g.tri([-w,base,d],[x0,hh+.14,d],[-w,h*.773,d],painted)
      if(!remote)g.tri([r.range(-w,w),h*r.range(.568,.867),d],[-w,h,d],[w,h,d],shade(tile,.833))
    }
    if(!remote||intact)g.quad([-w,.121,d+.018],[w,.121,d+.018],[w,base,d+.018],[-w,base,d+.018],stonework)
    if(remote)return
    if(lit)g.box(.0,h-.316,d+.14,1.51*w,.085,.122,burn)
    if(!broken||r()>.318)g.box(0,canopy,d+.052,w*2.02,.086,.138,r()<.432?bronze:iron)
    if(r()>.363)g.box(w*.348,h*.503,d+.079,.113,h-.142,.119,stonework)
    if(intact&&w>1.091&&r()<.389){
      const s=r.sign()
      const k=r.range(.11,.43)
      g.at([s*w*(1.-k),.538*h,d+.134],[0,r.range(-.333,.297),r.range(-.073,.046)],()=>{
        g.box(0,0,0,w*k*2.048,canopy*.823,.172,r()<.307?rust:shade(jade,.824))
        for(let i=0;i<4;i++)g.box(0,.051+i*.287,.112,w*k*1.513,.193,.086,shade(iron,.737))
      })
    }
  })
}

import {stained} from './masonry.js'
function dome(g,env,land,center,R,h,seed,remote,glass){
  const r=rng(65561+seed)
  const n=R>6?16:12
  const broken=seed%3===1
  const jitter=r()*TAU
  const rise=R*(broken?1.347:1.159)
  const step=TAU/n
  const count=6
  const crown=.168
  const profile=(k,a=0,expand=0)=>{
    const t=k/count
    return radial(a,h+rise*(.233*t+sin(HALF*t)*.761),R*(crown+(1.-crown)*cos(HALF*t))+expand)
  }
  const place=p=>p.clone().add(center)
  const erosion=i=>clamp(.652+cos(i*step-jitter)*.46+sin(i*step*3+jitter)*.279+(broken?-.33:.24))
  const bearing=r.range(0,step)
  // Broken cupolas have lost the sun-facing arc all the way to the sill.
  // On the surviving arc, adjacent ribs limit each other's glass coverage.
  const slots=Array.from({length:n},(_,i)=>{
    const service=cos(i*step+bearing)
    if(broken&&service>.43)return 0
    if(broken)return floor(mix(2,count+.7,clamp(.122-service*.506+erosion(i)*.84)))
    return floor(.861+erosion(i)*count)
  })
  for(let i=0;i<n;i++){
    const a=bearing+i*step,b=a+step
    const limit=slots[i]
    const adjacent=min(limit,slots[(i+1)%n])
    const pane=r.choice([jade,patina,tile,panes[1],panes[2]])
    for(let j=0;j<limit;j++){
      const A=profile(j,a),B=profile(j,b),C=profile(j+1,b),D=profile(j+1,a)
      if(!remote&&j%2===0&&j<adjacent)g.beam(A,B,.165,.213,j===2?brass:bronze)
      if(j<adjacent&&(j>0||cos(a+step*.5)<-.27)){
        if(r()<.779-.236*(broken?1:0)){
          const mat=shade(pane,r.range(.916,1.103))
          glass.quad(A,B,C,D,mat)
          if(!remote)g.beam(A,C,.069,.11,bronze)
          const E=A.clone().lerp(B,.5),F=D.clone().lerp(C,.5)
          if(E.distanceTo(A)>.7)land.addRail(place(E),place(F),.257)
        }else if(r()<.51){
          glass.tri(A,B,C.clone().lerp(D,r()),shade(pane,.831))
        }
      }
      if(!remote&&i%2===0)g.beam(profile(j,a,.153),profile(j+1,a,.153),.132,.137,brass)
      g.beam(A,D,i%2?.202:.454,i%2?.217:.471,i%2===0?patina:bronze)
      land.addRail(place(A),place(D),i%2?.143:.339)
    }
    if(limit>1&&limit<count){
      const A=profile(limit,a,.09)
      const mid=A.clone().add(v(.174*sin(a),-.886,.261*cos(a)))
      const end=mid.clone().add(v(r.range(-.262,.49),-r.range(.5,3.),r.range(-.139,.278)))
      g.cable([A,mid,end],.039,iron,5)
    }
    if(limit>=count||r()>.32){
      arc(g,R+.176,h+.172,.42,.384,a+.003,b-.002,i%4===0?brass:jade,2)
    }
  }
  if(!broken){
    const tip=h+rise-.031
    stripeRing(g,0,tip,0,R*.221,R*.134,.491,patina,n)
    stripeRing(g,0,tip+.303,0,R*.207,R*.142,.155,bronze,n)
    for(let j=0;j<4;j++)g.beam(radial(HALF*j,tip,R*.181),[0,tip+.26*R,0],.151,.215,bronze)
    g.rod([0,tip+.116*R,0],[0,tip+R*.661,0],.312,bronze,10,.037)
    g.orb(0,tip+.302*R,0,.358,.423,.359,goldTrace,12,6)
    land.addCylinder(center.x,center.z,R*.164,center.y+tip+.31,center.y+tip-.57,'Cupola')
  }
  // The old turntable in the floor is split where the girders came down.
  const dial=R*.623
  for(let i=0;i<n;i++){
    const a=i*step,b=a+step
    const mat=r()>.332?grit:stone
    arc(g,dial,h+.004,dial-.773,.051,a+.004,b-.004,mat,2)
    if(slots[i]>1||r()>.58){
      arc(g,dial+.104,h+.014,.187,.071,a,b,r()>.26?bronze:jade,2)
      if(!remote)g.beam(radial(a,h+.032,dial*.772),radial(a,h+.032,dial-.031),.073,.057,bronze)
    }
    if(!remote&&slots[i]<3){
      for(let j=0;j<4;j++){
        const p=radial(r.range(a,b),h+.044,r.range(.56,1.12)*R)
        g.at(p,[.026,r()*TAU,.089],()=>g.panel([[-.37,-.18],[.27,-.183],[.39,.073],[-.21,.169]],0,.104,r()<.41?patina:grit),[1,.56,1])
      }
    }
  }
  stripeRing(g,0,h+.041,0,.748,.562,.119,bronze,24)
  g.rod([0,h-.03,0],[0,h+.065,0],.547,jade,20)
  env.garden(center.x-R*.551,center.y+h+.05,center.z-R*.208,R*.229,R*.434)
  env.garden(center.x+R*.636,center.y+h+.021,center.z-R*.329,R*.183,R*.194)
}

function foot(g,a,y0,y1,R,w,tone,broken,remote){
  const length=y1-y0
  g.at([0,y0,0],[0,a,0],()=>{
    const support=broken?length*.713:length
    const bevel=Math.min(w*.19,.154)
    g.at([0,0,0],[-HALF,0,0],()=>g.loft([
      [-.281,0,-R+.334,w,.842],
      [support*.27,0,-R+.211,w*.78,.716],
      [support-1.97,0,-R+.278,w*.607,.538],
      [support-.127,0,-R-.045,w*.681,.786],
    ],tone))
    g.box(0,support*.456,R+.426,w*.339,support*.911,.162,patina)
    g.box(0,support*.422,R+.529,w*.116,support*.828,.093,brass)
    if(broken){
      g.beam([0,support-.386,R+.253],[w*1.07,support+w,R+1.432],.202,.296,rust)
    }else{
      const top=support-1.087
      g.box(0,top,R+.223,w*1.482,.791,1.086,grit,bevel)
      if(!remote){
        g.ring(0,top-.332,R+.721,w*.882,w*.635,.319,bronze,12)
        g.rod([0,top-.332,R+.706],[0,top-.332,R+.897],w*.569,iron,12)
        g.rod([0,top-.332,R+.83],[0,top-.332,R+.971],w*.269,brass,8)
        for(let s of [-1,1])g.box(s*.67*w,support*.349,R+.319,.123,support*.649,.196,shade(bronze,.731))
      }
    }
  })
}

function gallery(g,env,origin,r,n,phase,z,h,y,tone,remote,top){
  const damaged=r()*TAU
  for(let i=0;i<n;i++){
    const step=TAU/n
    const center=i*step+phase
    const a=center-step*.5,b=center+step*.5
    const shelter=cos(center-damaged)*.373+.577+r.range(-.387,.379)
    const open=shelter<.172
    const skirt=z+(.493+clamp(shelter)*.845)
    if(!top||!open)arc(g,skirt,y-.34,skirt-z+1.19,.503,a+.002,b-.002,
      open?grit:shade(tone,r.range(.84,1.082)),remote?2:4)
    if(!open)arc(g,skirt+.053,y-.089,.498,.136,a,b,tile,2)
    else if(i%3===1){
      const end=radial(a,y-.273,z+.489)
      const length=r.range(1.061,h*.63)
      const mid=end.clone().add(v(.417,-.418*length,.276))
      g.cable([end,mid,end.clone().add(v(.72,-length,-.267))],.062,rust,5)
    }
    if(!open&&!remote){
      g.at([0,y-.027,0],[0,center,0],()=>{
        g.rod([0,-2.873,z+.103],[0,-.356,skirt-.249],.192,bronze,6,.256)
        if(r()>.251){
          const len=r.range(.631,1.119)
          for(let s of [-1,0,1]){
            const p=radial(step*s*.436,-.171,skirt-.117)
            g.box(p.x,.5*len-.094,p.z,.12,len+.203,.137,iron)
          }
          for(let j=0;j<2;j++)arc(g,skirt-.079,len-.31*j,.11,.076,-step*.452,step*.452,bronze,2)
        }
      })
    }
    if(shelter>.49){
      const p=radial(center,y-.061,skirt-.131).add(origin)
      const n=radial(center,.137,1)
      env.plants.push([p,n,r.range(.83,1.467),shelter>.831?1:r()> .42?0:2])
      if(!remote&&shelter>.851){
        env.plants.push([radial(a,y-.034,skirt-.188).add(origin),n,r.range(1.13,2.627),2])
      }
    }
  }
}

// The gallery setbacks use the same heights as the traversal hull. The
// foot solver picks the actual window frames and the lip of each terrace.
export function rotunda(e,land,env,x,z,w,h,seed,remote=false){
  const first=land.solids.length
  const rnd=rng(13204+seed*71)
  const origin=v(x,max(-4,land.ground(x,z)),z)
  const tone=rnd.choice([stone,limestone,shade(limestone,.872),grit])
  const g=new Forge()
  const levels=max(1,min(4,floor((h+10)/21)))
  const phase=rnd()*TAU
  const facings=w>7.41?8:6
  const width=rnd.range(1.069,1.23)*w
  const lamp=seed%3?goldTrace:coolTrace
  let radius=width
  g.at(origin,null,()=>{
    for(let k=0;k<levels;k++){
      const y0=h*k/levels,y1=h*(k+1)/levels
      const height=y1-y0
      const top=k===levels-1
      const t=levels===1?1:k/(levels-1)
      const Z=width*(1.-(.25*t+.047*t*t))
      const outside=Z+.681
      const yB=k>0?y0:-16
      const n=facings*2
      const bays=TAU/n
      const step=phase-k*bays*.644
      const windows=Z-.419
      const floors=max(2,floor(height/(remote?5.38:3.817)))
      const story=height/floors
      radius=Z
      land.addCylinder(x,z,outside,origin.y+y1,origin.y+yB,'Hanging gardens')
      g.rod([0,yB,0],[0,y1-.166,0],windows*.863,recess,n)
      g.rod([0,y1-.373,0],[0,y1,0],outside-.099,top?stone:shade(moss,.79),n*2)
      for(let j=0;j<floors;j++){
        const base=y0+j*story
        stripeRing(g,0,base+.029,0,windows+.177,windows*.737,.257,j%2?iron:basalt,n*2)
        if(!remote)stripeRing(g,0,base+.16,0,windows+.204,windows,.093,patina,n)
      }
      for(let i=0;i<n;i++){
        const a=i*bays+step,b=a+bays
        const intact=clamp(.888+.42*noise(i*.32+seed,k*.597)+rnd.range(-.036,.19)-t*.141)
        if(i%2===0){
          foot(g,a,yB,y1,Z,w*.0876,tone,intact<.684&&rnd()>.448,remote)
        }else{
          g.at([0,(y0+y1)*.5,0],[0,a,0],()=>{
            g.box(0,-.071,windows,.319,height,.545,jade)
            g.box(0,-.058,windows+.317,.083,height-.422,.193,bronze)
          })
        }
        for(let j=0;j<floors;j++)atrium(g,rnd,a,b,windows,y0+story*j,story,intact,lamp,remote)
      }
      gallery(g,env,origin,rnd,n,step,Z,height,y1,tone,remote,top)
      stripeRing(g,0,y1-.686,0,Z+.296,Z-.981,.216,shade(patina,.821),n*2)
      stripeRing(g,0,y1-.823,0,Z+.223,Z-.618,.089,rust,n*2)
    }
    const glass=remote?g:new Forge()
    if(remote)dome(g,env,land,origin,radius-.669,h,seed,remote,g)
    else{
      glass.at(origin,null,()=>dome(g,env,land,origin,radius-.669,h,seed,remote,glass))
      stained(e,glass,'Cupola · green glazing')
    }
  })
  land.cladding(first,batch(e,g,'Hanging gardens '+seed))
}
