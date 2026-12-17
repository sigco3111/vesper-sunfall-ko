import {v,PI,TAU,HALF,sin,cos} from './math.js'
import {paint,metal} from './forge.js'
import {Fabricator} from './fabricate.js'
import {iron,bronze,zinc,brass,rust,trace} from './masonry.js'

const porcelain=paint(0xc6be9b,.342,.587)
const enamel=metal(0x385f5e,.43,.62),socket=metal(0x182120,.56,.471)
const hide=metal(0x6d4331,.66,.51),tarnish=metal(0x525a49,.59,.66)
const copper=metal(0x94623d,.558,.616)
const channel=trace(brass,.795)
const sides=[-1,1]

function hose(g,points,r,p){
  Fabricator.prototype.cable.call(g,points,r,p,8,false)
}

function shell(g){
  g.loft([[-1.514,0,.49,5.577,6.6],[.41,0,0,5.213,5.568],[.91,0,-.171,4.914,4.98]],iron)
  g.loft([[.563,0,.024,4.784,5.243],[1.25,0,-.04,4.507,4.973],[1.293,0,-.043,4.396,4.898]],socket)
  for(const s of sides){
    // Only one cheek still has a full porcelain facing.
    for(const a of sides)g.beam([s*4.534,0,1.041],[s*4.161,a*3.83,1.041],.745,1.171,tarnish,.079)
    for(let j=0;j<2;j++){
      const side=3.712-7.235*j
      g.box(s*3.861,side,1.28,.656,1.273,.506,rust,.137)
      g.rod([s*3.85,side,1.414],[s*3.85,side,1.628],.224,iron,8)
      const h=.706-j*2.76
      g.box(s*4.681,h,1.343,.513,2.497,.362,s<0||j?porcelain:bronze,.061)
      g.box(s*4.583,h,1.53,.083,1.894,.042,copper)
    }
    for(let j=0;j<4;j++)g.rod([s*4.296,1.741-1.251*j,1.269],[s*4.296,1.741-1.251*j,1.584],.104,brass,6)
  }

  // A stack of individually canted louvers and a pair of vertical guards.
  for(let i=0;i<7;i++){
    const width=3.721-i*.187
    const y=.8+i*.518
    g.at([0,y,1.496],[.518+.046*sin(i*19.),0,i===1?.053:0],()=>{
      const c=i===4?bronze:i%2?enamel:tarnish
      g.box(0,0,0,width*2,.147,1.047,c,.047)
      g.box(0,-.011,.541,1.947*width,.075,.094,i===4?channel:zinc,.021)
    })
  }
  for(let s of sides){
    g.beam([s*1.344,.051,1.81],[s*1.124,4.413,1.653],.179,.463,zinc,.062)
    g.beam([s*3.844,.231,1.625],[s*2.342,4.149,1.595],.349,.652,porcelain,.079)
    for(let j=0;j<3;j++){
      const x=s*(2.528+.211*j)
      hose(g,[[x,4.221,.572],[x,4.127,1.732],[s*(3.617+j*.289),2.982,1.899],
        [s*(3.87+j*.273),.419,1.64],[s*(3.396+j*.24),-.524,.97]],.108,j%2?hide:bronze)
    }
  }
  g.box(0,4.664,.962,6.116,.689,1.801,enamel,.162)
  g.box(0,4.953,1.621,4.423,.291,.774,brass,.085)
  g.box(0,.497,1.596,6.413,.206,.537,brass,.036)
}

function drum(g){
  g.at([0,-1.99,1.768],[0,HALF,0],()=>{
    g.turn([[-3.87,.72],[-3.49,1.041],[-2.98,1.384],[2.98,1.384],[3.557,1.043],[3.87,.726]],iron,20)
    // Retain one continuous helix, with enough slack for the free end
    // to clear the spool. The tail hangs under its own weight.
    const thread=[]
    const steps=15*16
    for(let j=0;j<=steps;j++){
      const theta=TAU*j/16+PI
      thread.push([-1.549*cos(theta),-1.549*sin(theta),-2.543+5.068*j/steps])
    }
    thread.push([-1.557,-.937,2.62],[-1.585,-2.91,2.649],[-1.47,-6.132,2.729],
      [-1.38,-8.642,2.51],[-1.462,-10.143,2.604])
    const start=g.count
    hose(g,thread,.159,copper)
    for(let j=start;j<g.count;j++){
      const phase=TAU*(j-start)/12
      // Continuous azimuth and length, no UV discontinuity on the seam.
      const theta=phase+.81*g.uv[j*2+1]
      g.uv[j*2]=188+cos(theta)
      g.uv[j*2+1]=sin(theta)
    }
    for(let j=0;j<6;j++){
      const a=TAU*j/6,x=.096*cos(a),y=.096*sin(a),z=-.573-.266*sin(2*a)
      g.cable([[-1.452+x,-9.714,2.593+y],[-1.472+x,-10.206,2.607+y],
        [-1.483+1.733*x,-10.428+z*.3,2.59+1.832*y],[-1.46+3.16*x,-10.428+z,2.571+2.822*y]],.039,j%2?hide:brass,5)
    }
    for(const s of sides){
      g.ring(0,0,2.867*s,2.015,1.276,.417,bronze,32)
      g.ring(0,0,3.113*s,1.947,1.682,.19,enamel,32)
      g.ring(0,0,3.441*s,1.365,.928,.783,tarnish,20)
      for(let j=0;j<12;j++){
        const a=TAU*j/12
        g.at([0,0,0],[0,0,a],()=>{
          g.box(0,1.459,s*3.12,.296,.751,.221,iron,.045)
          g.rod([0,1.422,s*3.211],[0,1.422,s*3.323],.117,zinc,6)
        })
      }
    }
  })
}

export function capstan(g,env){
  const origin=v(0,-24.28,50.132)
  g.at(origin,null,()=>{
    shell(g)
    drum(g)
    const end=(x,y,z)=>v(x,y,z).applyMatrix4(g.frame)
    const n=v(0,0,1).transformDirection(g.frame)
    for(let s of sides){
      // Retaining spring that holds the back scales over the drum.
      g.rod([s*3.622,5.716,-1.681],[s*2.951,4.623,2.094],.335,bronze,9,.229)
      g.rod([s*4.721,5.921,-1.146],[s*3.313,5.016,1.42],.537,zinc,12,.472,.087)
      g.beam([s*4.362,4.091,-1.739],[s*5.536,7.743,-.541],1.324,1.628,enamel,.211)
      for(let j=0;j<2;j++){
        const x=s*(3.926+.36*j)
        const points=[],size=s>0?3.493:1.961
        for(let i=0;i<=17;i++){
          const t=i/17
          points.push([x+(s*10.349-x)*t,-2.246-4.871*t-size*sin(PI*t)+j*.227,
            1.714*cos(PI*t)-.713*t+1.183*sin(PI*t)+j*.521])
        }
        hose(g,points,.176, j?zinc:hide)
      }
      g.box(s*3.833,-1.619,1.908,.63,3.795,1.642,iron,.122)
      g.box(s*3.876,-1.672,2.612,.884,1.736,.641,porcelain,.162)
      g.rod([s*3.89,-1.427,2.817],[s*3.89,-1.427,3.049],.207,brass,7)
      for(let k=0;k<3;k++){
        const pt=end(s*(2.67+k*1.021),4.977-.69*k,1.697-.158*k)
        if(s<0||k>0)env.plants.push([pt,n,1.327+.3*s,k%3])
      }
    }
    const yaw=Math.atan2(n.x,n.z)
    for(const [x,y,z,l,w] of [[-3.19,4.799,1.916,5.332,2.101],[3.96,3.485,1.25,9.586,1.772],
      [-2.133,-.979,3.024,3.746,1.274],[5.2,8.992,-.725,6.713,2.458],[-4.,9.964,-.512,4.279,3.718]]){
      env.vine(...end(x,y,z).toArray(),l,w,yaw)
    }
    g.land.addRail(end(-3.367,-1.91,1.791),end(3.367,-1.91,1.791),1.688)
  })
}
