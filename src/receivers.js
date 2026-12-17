import {v,rng,clamp,cos,sin,TAU,PI,HALF,floor,max,min,abs,mix,noise,sq} from './math.js'
import {Forge,paint,metal,shade,tint} from './forge.js'
import {stone,limestone,chalk,grit,basalt,night,dark,jade,zinc,bronze,iron,rust,moss,brass,gold,lumen,light,sun,coolTrace,goldTrace,ashlar,batch,stripeRing} from './masonry.js'

const sides=[-1,1]
const patina=metal(0x45645b,.432,.714)
const gunmetal=metal(0x334446,.324,.746)
const amber=metal(0xc9904e,.42,.66)
const copper=metal(0x88502c,.449,.59)
const recessed=paint(0x1f2826,0,.81,0,.674)
const radial=(r,a,h)=>v(r*sin(a),h,r*cos(a))

// Cylindrical blocks with a worn arris. An encoded UV locates the turntable
// in the same coordinate system as the surrounding copper diagram.
function paver(g,r,lo,hi,start,end,mat,h,n,index,site){
  const ring=[]
  const a=start+.016/lo,b=end-.016/lo
  const recession=r.range(.011,.056)
  for(let j=0;j<=n;j++)ring.push(radial(hi-r()**5*recession,mix(a,b,j/n),h))
  for(let j=n;j>=0;j--)ring.push(radial(lo+r()**5*recession,mix(a,b,j/n),h))
  const m=radial(.5*(hi+lo),(start+end)*.5,h)
  const rim=ring.map(p=>{
    const d=p.distanceTo(m)
    return p.clone().lerp(m,clamp((.017+r()**4*.082)/d))
  })
  const side=shade(mat,.67),edge=shade(mat,.844)
  const first=g.count
  const up=v(0,1,0)
  const hub=g.vertex(m,up,mat)
  for(let point of ring)point.y-=.018+r.range(0,.019)
  for(let k=0;k<ring.length;k++){
    const next=(k+1)%ring.length
    const A=ring[k],B=ring[next],C=rim[next],D=rim[k]
    g.quad(A,B,C,D,edge)
    g.quad(v(A.x,-.149,A.z),v(B.x,-.149,B.z),B,A,side)
    const i=g.vertex(D,up,mat)
    g.vertex(C,up,mat)
    g.index.push(hub,i,i+1)
  }
  for(let i=first;i<g.count;i++){
    g.uv[2*i]=256+64*index+g.pos[3*i]-site.x
    g.uv[2*i+1]=g.pos[3*i+2]-site.z
  }
}

function dial(g,r,env,site,index){
  const R=site.r
  g.rod([0,-.327,0],[0,-.097,0],R-.137,recessed,88)
  const outer=R-2.163
  const layers=R>12?4:3
  for(let j=0;j<layers;j++){
    const count=(2+j)*8
    const inner=mix(4.184,outer,j/layers)
    const out=mix(4.184,outer,(j+1)/layers)
    const t0=j*PI/8
    const tones=[stone,shade(limestone,.822),shade(stone,.874),stone,shade(stone,1.151)]
    for(let i=0;i<count;i++){
      const a=t0+i*TAU/count,b=a+TAU/count
      const mat=r.choice(tones)
      paver(g,r,inner+.017,out-.016,a,b,mat,r.range(.004,.038),3,index,site)
    }
  }
  for(let i=0;i<40;i++){
    const a=i*TAU/40,b=a+TAU/40
    const broken=r()<.077&&i%5>0
    const mat=broken?grit:i%4?limestone:stone
    const height=broken?-.063:r.range(.014,.083)
    paver(g,r,R-1.714,R-.103,a,b,mat,height,4,index,site)
    const angle=(a+b)*.5
    const pt=radial(R-.928,0,height)
    if(!broken){
      g.at([0,0,0],[0,angle,0],()=>{
        for(let sign of sides){
          g.box(sign*.446,height+.013,R-.367,.116,.039,.108,bronze)
          g.box(sign*.446,height+.013,R-1.498,.116,.039,.108,bronze)
        }
        if(i%5===0){
          g.box(pt.x,pt.y+.026,pt.z,.633,.098,1.296,basalt,.044)
          g.box(pt.x,pt.y+.091,pt.z,.451,.092,1.11,jade,.032)
          g.box(pt.x,pt.y+.138,pt.z,.132,.036,.762,coolTrace)
        }
      })
    }else{
      for(let j=0;j<5;j++){
        const p=radial(r.range(R-1.56,R-.364),r.range(a,b),.009)
        g.at(p,[.058,r.range(-.68,.673),r.range(-.162,.143)],()=>{
          g.box(0,0,0,r.range(.238,.724),r.range(.094,.172),r.range(.24,.78),r.choice([grit,stone,moss]),.062)
        })
      }
    }
  }
  for(let i=0;i<4;i++){
    const q=R-1.81-i*.112
    stripeRing(g,0,.026,0,q+.069,q-.046,.139,[bronze,iron,brass,patina][i],96)
  }
  g.rod([0,-.153,0],[0,.019,0],4.167,gunmetal,64)
  for(let q of [4.151,3.431,2.554]){
    stripeRing(g,0,.051,0,q,q-.149,.103,brass,80)
    stripeRing(g,0,.057,0,q-.216,q-.264,.067,index===2?light:lumen,80)
  }
  for(let i=0;i<32;i++){
    const a=i*TAU/32,b=a+TAU/32
    const q=i%8===0
    stripeRing(g,0,.042,0,3.752,3.48,q?.101:.068,q?bronze:jade,3,[a+.009,b-.009])
    g.at([0,0,0],[0,a,0],()=>{
      g.box(0,.069,2.937,q?.193:.067,.093,.413,i%4?zinc:brass)
      if(q){
        g.rod([0,.041,3.626],[0,.166,3.626],.127,bronze,8)
        stripeRing(g,0,.176,3.626,.097,.066,.029,gold,10)
      }
    })
  }
}

function flutes(g,r,env,site,index){
  const {x,y,z,r:R}=site
  const num=index===0?20:24
  const cell=TAU/num
  const behind=R-1.311
  const H=y+11
  const width=2*R*sin(cell*.5)
  const sensor=index===2?coolTrace:goldTrace
  const tone=[limestone,stone,shade(limestone,.89)][index]
  // A basalt service drum, a bracketed race and chevron ribs. Ladders and
  // countersinks stay inside the toes' vertical clearance at the edge.
  g.rod([0,-H,0],[0,-.171,0],behind+.267,basalt,num*2)
  g.rod([0,-2.36,0],[0,-.257,0],R-.291,gunmetal,72)
  for(let i=0;i<num;i++){
    const phase=i*cell
    const broken=(i+index)%7===3
    const alive=i%(index?4:5)===0
    const c=broken?shade(grit,.797):i%4===2?jade:tone
    const b=index===1?i%3===2:i%4===1
    const h0=H*r.range(.594,.925)
    g.at([0,0,0],[0,phase,0],()=>{
      const offset=R-.681
      const W=width*.835
      const cover=R-.229
      const lower=broken?-r.range(5.117,8.893):-2.096
      // Each outer leaf is bedded in a bus bar and assembled in shorter
      // worn blocks. The inner steel remains visible between courses.
      g.box(0,-h0*.5-1.1,behind+.134,width*.694,h0,1.213,iron)
      const count=1+floor((h0+lower)/6.1)
      const step=(h0+lower)/count
      for(let j=0;j<count;j++){
        const y=lower-(j+.5)*step
        const mat=shade(c,r.range(.888,1.072))
        if(j<3){
          g.at([0,y,offset-.119],[0,0,r.range(-.011,.004)],()=>{
            ashlar(g,r,W,step-.026,1.222,mat,.094,j===0&&broken||r()<.173,false)
          })
        }else g.box(0,y,offset-.117,W,step-.031,1.143,mat)
      }
      for(let sign of sides){
        g.rod([sign*.551*W,-h0+.47,offset-.047],[sign*.551*W,-2.019,offset-.047],.118,b?bronze:jade,8)
      }
      for(let j=0;j<5;j++){
        const h=-3.46-2.846*j
        const w=width*.438
        if(h<lower-1.11&&j<3&&b){
          g.box(0,h,cover+.088,w,.227,.157,iron)
          g.box(0,h,cover+.192,w*.671,.067,.074,brass)
        }
      }
      if(!b&&!broken){
        const tall=alive?11.41:7.137
        const width=W*(alive?.531:.223)
        g.panel([[-width*.5,-3.147],[width*.5,-3.147],[width*.5,-tall+.787],
          [.0,-tall-.14],[-width*.5,-tall+.787]],cover+.092,.171,patina,.046)
        g.box(0,-.5*(tall+3.)+.116,cover+.174,width*.624,tall-4.01,.159,night)
        g.box(0,-.5*(tall+3.)+.138,cover+.273,alive?.149:.088,tall-4.362,.095,alive?sensor:bronze)
        g.box(0,-3.236,cover+.144,width+.297,.206,.31,bronze,.056)
        if(alive){
          for(let s of sides)g.box(s*width*.371,-.5*(tall+3.)+.197,cover+.262,.062,tall-3.96,.069,copper)
          g.rod([0,-tall+.672,cover+.019],[0,-tall+.672,cover+.337],.382,jade,10)
          g.ring(0,-tall+.672,cover+.354,.318,.212,.102,brass,10)
        }
      }
      if(b||broken){
        const at=broken?behind+.291:cover+.037
        const q=broken?W*.711:W*.472
        g.box(0,-4.014,at,q,3.861,.421,iron,.086)
        for(let j=0;j<10;j++){
          const atY=-3.112-j*.243
          g.at([0,atY,at+.282],[.334,0,0],()=>g.box(0,0,0,q*.877,.101,.364,j===1?copper:patina))
        }
        if(broken)for(let s of sides){
          const a=s*W*.33
          g.rod([a,lower-.817,offset],[a,-2.113,offset],.202,copper,8)
          g.rod([a,lower+.72,offset],[a,lower+1.07,offset],.264,jade,8)
        }
      }
      g.box(0,-1.66,R-.222,W,.831,.432,grit)
      if(alive||b)g.box(0,-2.741,R-.183,W*.9,1.44,.417,copper,.086)
      if(alive){
        g.ring(0,-2.826,R+.094,.641,.484,.477,jade,18)
        g.rod([0,-2.826,R-.014],[0,-2.826,R+.222],.446,iron,12,.326)
        g.rod([0,-2.826,R+.174],[0,-2.826,R+.294],.175,sensor,8)
      }
    })
    if(i!==0&&i!==1&&i!==num-1&&r()>.391){
      const p=radial(R-.151,phase,.032).add(v(x,y,z))
      const n=radial(1,phase,.046)
      env.plants.push([p,n,r.range(.746,1.527),b?2:1])
      if(r()>.429)env.plants.push([p,n,r.range(.637,1.276),0])
    }
  }
  for(let j=0;j<6;j++){
    const outer=R+[.006,.121,-.053,-.187,-.306,-.177][j]
    const depth=[.346,.234,.31,.835,.25,.462][j]
    const height=[-.241,-.513,-.804,-1.314,-1.831,-2.118][j]
    stripeRing(g,0,height,0,outer,outer-.821,depth,[stone,brass,grit,jade,copper,patina][j],80)
  }
}

export function shell(g,env,site,index){
  const r=rng(89066+index)
  flutes(g,r,env,site,index)
  dial(g,r,env,site,index)
}
