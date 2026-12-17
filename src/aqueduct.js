import {v,cos,sin,PI,TAU,HALF,rng,mix,clamp,abs,hypot,floor,min,max} from './math.js'
import {Forge,metal,shade,tint} from './forge.js'
import {stone,limestone,chalk,grit,basalt,night,dark,jade,zinc,bronze,iron,rust,moss,brass,gold,coolTrace,goldTrace,ashlar,batch} from './masonry.js'

const both=[-1,1]
const copper=metal(0x815a36,.451,.67), patina=metal(0x355c53,.493,.61)
const blocks=[limestone,stone,shade(limestone,.862),shade(stone,1.126)]
const wood=shade(iron,.824)

function escutcheon(g,x,y,z,R,hand){
  g.at([x,y,z],null,()=>{
    g.rod([0,0,-.388],[0,0,.087],R*1.091,basalt,10,.924*R)
    g.ring(0,0,.129,R,.766*R,.285,bronze,18)
    g.ring(0,0,.102,.696*R,.642*R,.128,jade,18)
    g.rod([0,0,.071],[0,0,.325],.345*R,brass,8,.298*R)
    for(let j=0;j<6;j++){
      const t=j*TAU/6
      g.at([0,0,.139],[0,0,t],()=>g.box(0,R*.611,0,.082,.732*R,.167,j===0?brass:iron))
    }
    g.rod([0,0,.243],[0,0,.388],R*.179,hand?coolTrace:goldTrace,8)
  })
}

// The cutwater at the base and the ledge beneath the arch are reflected
// in the climb path. Side conduits wrap around an inspection wheel.
function pier(g,r,land,env,x,y,z,base,p,w,rise,i,damaged,hand){
  const H=y-base
  if(H<.2)return
  const half=.846*p,side=w*.514
  const sill=min(2.841,base+H*.317)
  const footing=max(sill,base+3.17)
  const belt=-rise*.731
  const cap=-1.116
  const dry=base>-1.71
  const growing=H>7.23
  land.addBox(x,z,half,side,y,base,'Aqueduct pier')
  g.at([x,y,z],null,()=>{
    g.box(0,-H*.5,0,half*1.958,H,w*.757,basalt,.137)
    if(H>5.92){
      const h=footing-y
      const b=max(h-2.41,-H)
      g.at([0,0,0],[-HALF,0,0],()=>g.loft([
        [-H-.31,0,0,half*1.393,w*.677,.297],
        [b,0,0,half*1.274,w*.636,.223],
        [h,0,0,half*1.121,w*.593,.183],
      ],grit))
      g.box(0,h-.193,0,half*2.327,.531,w*1.21,stone,.112)
      g.box(0,h-.54,0,half*2.35,.218,w*1.22,patina)
      land.addBox(x,z,half*1.216,w*.607,footing,base,'Cutwater')
      if(!dry){
        const water=-y
        g.box(0,water+.28,0,half*2.587,.361,w*1.213,shade(moss,.786),.119)
        for(let sign of both){
          for(let j=-1;j<=1;j++){
            const a=v(sign*half*1.206,water+.381,j*side*.569)
            const b=a.clone().add(v(sign*.268,-.59,0))
            g.beam(a,b,.43,1.69,shade(basalt,.845))
          }
        }
      }
    }
    for(let s of both){
      g.at([0,0,0],[0,s>0?0:PI,0],()=>{
        const mat=i%3?limestone:stone
        g.box(0,-H*.5,.853*side,half*1.213,H,.319*side,mat,.174)
        g.box(0,-H*.462,side-.023,.632*half,H*.889,.262,night)
        g.box(0,-H*.454,side+.058,.342*half,H*.883,.157,patina)
        if(H>3)g.box(0,-H*.534,side+.14,.098,H*.709,.115,damaged?copper:hand?goldTrace:brass)
        for(let sign of both){
          const t=sign*half*.718
          const dz=.784*side
          const L=-H+.45
          if(L<cap){
            g.rod([t,L,dz],[t,cap,dz],.248,copper,8)
            g.rod([t*1.17,L,dz-.21],[t*1.17,cap,dz-.21],.118,patina,6)
          }
          for(let j=1;j<H/5.36;j++){
            const k=-5.36*j+.08
            g.box(t,k,dz,.734,.26,.768,iron)
            g.box(t,k+.087,dz,.582,.077,.816,bronze)
            g.box(sign*.412*half,k-.187,side-.023,.326*half,.078,.146,grit)
          }
          if(H>rise+7.56&&!damaged){
            const end=-min(H-1.1,rise+11.26)
            const t0=sign*(half-.317)
            g.fin([[.49*side,end-.2],[.8*side,end],[side,belt-1.841],
              [side,belt],[.472*side,belt-.157]],t0,.782,stone,.086)
          }
        }
        if(H>rise+.25&&!damaged){
          g.box(0,belt-.336,side-.29,p*1.294,2.366,.829,grit,.176)
          g.box(0,belt-.793,side+.065,p*1.033,1.853,.559,jade,.108)
          escutcheon(g,0,belt-.691,side+.713,1.313,hand)
          g.at([0,0,side+.468],null,()=>{
            g.panel([[-1.36,belt-.97],[-.31,belt-3.719],[.31,belt-3.719],
              [1.36,belt-.97]],0,.473,bronze,.151)
            g.panel([[-.789,belt-1.03],[0,belt-3.31],[.789,belt-1.03]],.223,.15,basalt)
          })
          for(let a of both){
            const o=half*.67*a,m=p*.716*a
            g.beam([o,belt+1.42,.864*side],[m,cap,side-.071],.466,.673,copper)
            g.box(o,belt+1.53,side-.354,.998,1.42,.928,mat,.23)
          }
        }
        if(s>0)for(let a of both){
          const lateral=half*.945*a
          const length=H*.764
          g.box(lateral,-H*.558,0,.159,length,w*.573,grit)
          if(a<0&&growing){
            g.box(lateral-.203,-H*.501,0,.472,length,.623,iron)
            g.box(lateral-.424,-H*.552,0,.153,length*.753,.311,bronze)
          }
        }
      })
      if(growing&&r()>.19){
        env.plants.push([v(x+r.range(-.737,.734)*p,y+.102,z+s*side),v(0,.136,s),r.range(.893,1.596),1])
        if(H>rise+.25)env.plants.push([v(x+.59*p,y+belt+.67,z+s*side),v(0,.11,s),r.range(.922,2.179),2])
      }
    }
    if(H>rise+.99){
      g.box(0,belt,0,p*2.248,1.439,w*1.126,stone,.21)
      g.box(0,belt-.806,0,p*2.062,.273,w*1.097,bronze)
      g.box(0,belt-.989,0,p*1.94,.169,w*1.074,basalt)
    }
    g.box(0,-.547,0,p*1.842,1.014,w,stone,.149)
    if(!damaged){
      const side=i%2===0?1:-1
      const edge=side*w*.413
      g.box(0,.39,edge,p*.511,1.407,1.16,stone,.176)
      g.box(0,1.114,edge,p*.539,.217,1.274,bronze,.063)
      g.rod([0,1.22,edge],[0,1.84,edge],p*.176,jade,8,p*.092)
      g.rod([0,1.41,edge],[0,1.533,edge],p*.169,hand?coolTrace:goldTrace,8,p*.15)
      g.rod([0,1.813,edge],[0,2.533,edge],p*.093,bronze,8,p*.024)
    }
  })
}

function voussoir(g,r,w,R,u,a,b,p,key,end){
  const depth=w*.831
  // Each voussoir has its own recessed soffit. Trim rings are continuous
  // over the mortar joints until the last complete stone of a broken arc.
  const inside=R-u*.908
  const outside=R+u*(key?.873:.632)
  const block=(inner,outer,z,d,tone,shrink=0)=>{
    const lo=a+shrink,hi=b-shrink
    const pos=(theta,r,z)=>v(r*cos(theta),r*sin(theta),z)
    const h=z+d*.5,l=z-d*.5
    const A=pos(lo,inner,h),B=pos(lo,outer,h),C=pos(hi,outer,h),D=pos(hi,inner,h)
    const E=pos(lo,inner,l),F=pos(lo,outer,l),G=pos(hi,outer,l),H=pos(hi,inner,l)
    g.quad(A,B,C,D,tone)
    g.quad(F,E,H,G,tone)
    g.quad(E,F,B,A,shade(tone,.691))
    g.quad(G,H,D,C,shade(tone,.798))
    g.quad(F,G,C,B,shade(tone,1.067))
    g.quad(H,E,A,D,shade(tone,.711))
  }
  block(inside+.08,outside,0,depth,p,.0014)
  block(inside-.265,inside+u*.31,0,depth+.158,basalt)
  block(inside-.103,inside+.03,0,depth+.246,key?brass:patina)
  if(key||end){
    block(inside-.412,outside+.08,0,depth+.419,end?grit:copper,.017)
    const t=.5*(a+b)
    g.at([R*cos(t),R*sin(t),0],[0,0,t-HALF],()=>{
      for(let s of both){
        const edge=s*(depth*.5+.31)
        g.box(0,0,edge,.57,u*1.496,.323,patina)
        g.box(0,0,edge+s*.171,.126,u*1.221,.09,bronze)
        g.rod([0,-.331,edge],[0,-.331,edge+.22*s],.337,bronze,8)
      }
    })
  }else{
    for(let s of both)block(inside+.351,inside+.531,s*(depth*.5+.043),.112,r()>.183?iron:bronze,.005)
  }
}

function deck(g,r,land,env,x,z,y,w,span,broken,hand){
  const half=span*.5,mouth=w*.497
  const depth=1.78
  if(broken){
    const opening=[]
    for(let s of both){
      const length=span*r.range(.097,.183)
      opening.push(length)
      const center=x+s*(half-length*.5)
      land.addBox(center,z,length*.516,mouth,y,y-depth,'Skyway')
      g.at([x+s*half,y,z],[0,s===1?0:PI,0],()=>{
        // The surviving roadbed breaks along its original slab seams.
        g.box(-length*.417,-1.426,0,length*.814,.643,w*.779,basalt,.094)
        for(let i=-3;i<=3;i++){
          const run=length*r.range(.684,1.153)
          const at=i*w/7
          const sub=run*r.range(.69,.97)
          g.at([-sub*.5,-.891,at],[0,.027*r.sign(),r.range(.032,.07)],()=>{
            g.box(0,0,0,sub,1.34,w*.14,i%2?stone:grit,.091)
          })
          g.at([-run*.5,-.207,at],[r.range(-.07,.07),0,r.range(.027,.14)],()=>{
            g.box(0,0,0,run,r.range(.282,.731),w*.141,r.choice(blocks),.093)
          })
          for(let k=0;k<2;k++){
            const p=v(-sub,-.687+k*.429,at+r.range(-.32,.39))
            const b=p.clone().add(v(r.range(-1.38,-.56),-.183,.14))
            const c=b.clone().add(v(-r.range(.328,1.412),r.range(-1.53,.446),r.range(-.518,.421)))
            g.cable([p.add(v(.651,0,0)),b,c],.053,iron,5)
          }
          if(i%2){
            const loc=v(-run*.913,-.278,at)
            env.plants.push([v(x+s*(half+loc.x),y+loc.y,z+at*s),v(-s,.135,0),r.range(.674,1.476),1])
          }
        }
      })
    }
    for(let i=0;i<3;i++){
      const zz=z+mouth*(.569-.612*i)
      const left=x-half+opening[0]*.527,right=x+half-opening[1]*.57
      const drop=3.86+i*2.782
      let last=v(left,y-1.14,zz)
      for(let j=1;j<=24;j++){
        const t=j/24
        const bend=t*(1.-t)*4.
        const next=v(mix(left,right,t),y-1.14-drop*bend,zz+.438*bend)
        g.rod(last,next,i===1?.116:.082,i===1?iron:wood,6)
        if(j%4===0)g.rod(last.clone().lerp(next,.48),last.clone().lerp(next,.638),.184,bronze,7)
        last=next
      }
    }
    return
  }
  land.addBox(x,z,half+.02,mouth,y,y-depth,'Skyway')
  g.at([x,y,z],null,()=>{
    g.box(0,-.918,0,span,1.546,w*.971,grit,.161)
    g.box(0,-1.604,0,span,.352,w*1.046,patina)
    g.box(0,-1.803,0,span,.122,w*1.022,bronze)
    g.box(0,-.198,0,span,.225,w*.969,basalt)
    const count=17,run=span/count
    const collapse=r.range(-.317,.317)*span
    for(let i=0;i<count;i++){
      const xx=(i+.5)*run-half,dz=r.range(-.291,.417)
      for(let s of both){
        const edge=s*mouth
        const length=mouth+dz*s
        const center=(edge-dz)*.5
        g.at([xx,-.111,center],[-HALF,0,0],()=>{
          ashlar(g,r,run-.017,length-.062,r.range(.19,.346),r.choice(blocks),.059,i%5===1,false)
        })
        g.box(xx,-.582,edge,run-.024,.94,.497,r.choice(blocks),.114)
        if(i%3===0)g.box(xx,-1.166,edge,run*.418,.759,.741,bronze,.081)
        g.box(xx,-1.209,edge,run,.241,.322,jade)
        if(abs(xx-collapse)>3.587&&r()>.188){
          const tall=r.range(.316,.889)
          const inward=s*mouth*.918
          g.box(xx,tall*.381,inward,run-.062,tall,.621,r.choice(blocks),.121)
          if(r()>.342)g.box(xx,tall*.868,inward,run-.068,.169,.745,i%6?grit:patina)
          if(i%4===1)g.box(xx,tall*.373,inward+.381*s,.128,tall+.031,.123,hand?copper:bronze)
        }else if(r()>.39){
          g.at([xx,.024,edge*.728],[.052,r.range(-.34,.43),.013],()=>{
            g.box(0,0,0,run*r.range(.237,.69),r.range(.144,.419),.494,grit,.088)
          })
        }
        if(r()>.426){
          env.plants.push([v(x+xx,y+.13,z+edge+.082*s),v(0,.058,s),r.range(.711,1.637),r()<.63?1:2])
        }
      }
    }
    for(let s of both){
      for(let j=0;j<2;j++)g.box(0,.039,s*(1.379+.431*j),span,.156,.112,j?bronze:jade)
      // Drain channels pass beneath the outer lip, held by transverse saddles.
      for(let i=0;i<2;i++)g.rod([-half,-1.247,mouth*s-i*.497*s],[half,-1.247,mouth*s-i*.497*s],.218,i?iron:bronze,10)
    }
  })
  env.garden(x,y+.053,z+mouth*.808,half*.84,mouth*.097)
}

export function viaduct(e,land,env,z,x0,count,span,y,rise,broken,seed){
  const g=new Forge(),r=rng(899+seed)
  const first=land.solids.length
  const R=span*.448,w=span*.298,s=span*.067
  const hand=seed%2
  for(let i=0;i<=count;i++){
    const x=x0+i*span
    const base=max(-14.,land.ground(x,z)-9.)
    const damaged=broken.includes(i-1)&&broken.includes(i)
    pier(g,r,land,env,x,y-(damaged?rise*1.023:0.),z,base,span*.119,w,rise,i,damaged,hand)
  }
  for(let i=0;i<count;i++){
    const x=x0+(i+.5)*span
    const gap=broken.includes(i)
    const cy=y-rise-R*.366
    const n=26
    const step=PI/n
    const endR=gap?floor(r.range(4,8)):n
    const endL=gap?n-floor(r.range(4,8)):n
    const arc=(a,b)=>land.addArch(x,cy,z,R-.134*s,.821*s,w*.418,a*step,b*step)
    arc(0,endR)
    if(gap)arc(endL,n)
    g.at([x,cy,z],null,()=>{
      for(let j=0;j<n;j++){
        if(j>=endR&&j<endL)continue
        const a=step*j,b=a+step
        const end=gap&&(j===endR-1||j===endL)
        voussoir(g,r,w,R,s,a,b,r.choice(blocks),j===12||j===13||j%5===2,end)
        const lx=(R+.42*s)*cos(b),h=(R+.42*s)*sin(b)
        const dy=y-cy-h-1.361
        if(j%2===1&&dy>.0&&!gap&&j<n-2){
          g.box(lx,h+dy*.5,0,.771,dy,w*.624,j%3?patina:stone)
          for(let sign of both){
            const zz=w*.342*sign
            g.box(lx,h+dy*.5,zz,.146,dy,.73,bronze)
            if(dy>3.641){
              const u=lx-.071,v=lx-2.887
              g.beam([u,h-.107,zz],[v,y-cy-1.576,zz],.257,.312,iron)
            }
          }
        }
        if(end||r()>.867&&dy>2.729){
          const k=(a+b)*.5
          const p=v(x+(R+.572*s)*cos(k),cy+(R+.572*s)*sin(k),z+w*.42)
          env.plants.push([p,v(0,.081,1),r.range(.823,1.561),1])
        }
      }
    })
    deck(g,r,land,env,x,z,y,w,span,gap,hand)
  }
  land.cladding(first,batch(e,g,'Skyway '+seed))
}
