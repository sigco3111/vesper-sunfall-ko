import { paint,metal,glow,shade } from './forge.js'
import { v,PI,HALF,TAU,cos,sin } from './math.js'

export const shell=paint(0xdfd8c7,.364,.317), white=paint(0xf3eedc,.282,.301), aged=paint(0xb0aea0,.46,.411)
export const slate=metal(0x3b5158,.285,.68), raven=metal(0x1b2b34,.32,.68), voided=metal(0x0d1920,.42,.51)
export const iron=metal(0x53626a,.32), steel=metal(0x9aaab0,.23), chrome=metal(0xd7e2dc,.164,.94)
export const brass=metal(0xd39247,.295), gold=metal(0xf3bf69,.24,.78), copper=metal(0x995427,.35,.68), umber=metal(0x583721,.38)
export const teal=paint(0x105361,.54,.28), enamel=paint(0x993818,.44,.32), ember=glow(0xff6315,3.7)
export const aqua=glow(0x28ecff,3.8), core=glow(0x91ffff,6.3), cyan=glow(0x00cdef,2.7)
export const wire=paint(0x121719,.18,.52)

// Convex front glass for the optical servos. Coordinates on the emitting
// surface are continuous through the centre, including the angular seam.
export function lens(g,z,r,sag,eye=false){
  const base=eye?24:22
  const start=g.vertex(v(0,0,z+sag),v(0,0,1),teal,base+.5,.5)
  const sides=eye?42:r>.035?24:16,loops=eye?6:4
  for(let i=1;i<=loops;i++){
    const size=i/loops
    const row=g.count
    for(let j=0;j<sides;j++){
      const a=j*TAU/sides,x=size*cos(a),y=size*sin(a)
      const normal=v(x*2.*sag/r,y*2.*sag/r,1.).normalize()
      g.vertex(v(x*r,y*r,z+sag*(1.-size*size)),normal,teal,base+.5+.5*x,.5+.5*y)
      const next=row+(j+1)%sides
      if(i===1)g.index.push(start,row+j,next)
      else g.index.push(row+j-sides,row+j,next,row+j-sides,next,next-sides)
    }
  }
  g.parts++
}

// Sintered rings and exposed flywheels share the same machining vocabulary across the frame.
export function bearing(g,x,y,z,r,s,detail=1,light=true){
  g.at([x,y,z],[0,s*HALF,0],()=>{
    g.turn([[-.26*r,.85*r],[-.16*r,r],[.05*r,r],[.16*r,.91*r],[.18*r,.52*r]],raven,20)
    g.ring(0,0,r*.091,r*.959,r*.87,r*.087,iron,24)
    g.ring(0,0,r*.143,r*.839,r*.781,r*.08,brass,24)
    g.ring(0,0,r*.18,r*.719,r*.52,r*.071,voided,24)
    if(light)g.ring(0,0,r*.219,r*.652,r*.571,r*.027,cyan,42)
    g.turn([[.16*r,.502*r],[.245*r,.46*r],[.283*r,.39*r]],iron,12)
    g.ring(0,0,r*.29,r*.373,r*.269,r*.064,steel,25)
    g.turn([[.28*r,.281*r],[.323*r,.241*r]],light?voided:brass,24)
    if(light){
      g.ring(0,0,r*.328,.268*r,.215*r,.024*r,r> .15?brass:iron,24)
      lens(g,.334*r,.213*r,.053*r)
    }
    if(detail)for(let i=0;i<8;i++){
      g.at([0,0,0],[0,0,TAU*i/8],()=>{
        g.panel([[.513*r,-.029*r],[.75*r,-.106*r],[.829*r,-.083*r],[.767*r,.087*r],[.573*r,.059*r]],.199*r,.106*r,slate)
        g.rod([r*.729,0,.236*r],[r*.729,0,.268*r],.056*r,steel,6)
        g.rod([r*.729,0,.268*r],[r*.729,0,.271*r],.029*r,voided,6)
        g.box(.621*r,0,.25*r,.064*r,.037*r,.009*r,i%2?brass:gold)
        g.box(.362*r,0,.316*r,.088*r,.023*r,.023*r,iron)
      })
    }
  })
}
export function rotor(g,x,y,z,r,s){
  g.at([x,y,z],[0,s*HALF,0],()=>{
    for(let i=0;i<3;i++){
      g.ring(0,0,0,r,.927*r,r*.089,chrome,10,[i*TAU/3,i*TAU/3+1.52])
      g.ring(0,0,0,.871*r,.817*r,r*.087,cyan,12,[i*TAU/3+.41,i*TAU/3+1.54])
      g.at([0,0,0],[0,0,TAU*i/3],()=>{
        g.panel([[.4*r,0],[.5*r,-.113*r],[.97*r,-.069*r],[.91*r,.145*r],[.54*r,.098*r]],0,.108*r,brass)
        g.box(.72*r,.022*r,.061*r,.236*r,.041*r,.013*r,aged)
        g.rod([.878*r,.021*r,.048*r],[.878*r,.021*r,.068*r],.046*r,iron,6)
        for(let j=0;j<6;j++){
          const a=.41+.189*j
          const x=.911*r*cos(a),y=.911*r*sin(a)
          g.rod([x,y,-.009*r],[x,y,.049*r],.048*r,slate,6)
        }
      })
    }
  })
}
export function vent(g,x,y,z,s,n,size,angle=0){
  g.at([x,y,z],[angle,0,0],()=>{
    g.box(0,0,0,.047*size,.24*size,n*.073*size,voided)
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*.073*size
      g.beam([s*.037*size,-.104*size,u+.027*size],[s*.037*size,.105*size,u-.027*size],.03*size,.023*size,i%3?iron:steel)
    }
  })
}
export function hose(g,start,c1,c2,end,r,p=wire,n=9){
  const points=[]
  for(let i=0;i<=n;i++){
    let t=i/n,u=1-t
    points.push(start.map((x,j)=>x*u*u*u+c1[j]*3*u*u*t+c2[j]*3*u*t*t+end[j]*t*t*t))
  }
  g.cable(points,r,p,6)
  for(let s of [0,1]){
    const p=points[s?n:0],q=points[s?n-1:1]
    const run=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
    if(run<r*.8)continue
    const at=t=>p.map((c,i)=>c+(q[i]-c)*t)
    const reach=Math.min(.88,r*2.03/run)
    g.rod(p,at(reach),r*1.32,iron,10,r*1.163)
    g.rod(at(.581*reach),at(.82*reach),r*1.337,s?brass:steel,10)
  }
}
export function pin(g,x,y,z,s,r=.023,p=steel){
  g.rod([x,y,z],[x+r*s*.66,y,z],r,p,6)
  g.rod([x+r*s*.66,y,z],[x+r*s*.68,y,z],r*.46,voided,6)
}
export function arrows(g,x,y,z,s,size,p=gold){
  for(let i=0;i<3;i++){
    let d=z+(i-1)*.069*size
    g.fin([[d-.035*size,y+.057*size],[d+.003*size,y+.057*size],[d+.042*size,y-.057*size],[d+.008*size,y-.057*size]],x,.007*size,p)
  }
}
