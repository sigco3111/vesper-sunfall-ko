import {v,TAU,PI,HALF,abs,min,max,sin,cos,pow,mix,smooth,sqrt,clamp} from './math.js'
import {shade,paint,tint} from './forge.js'
import {leather,suede,midnight,dusk,boot,red,verm,wine,woven} from './textiles.js'
import {aged,raven,slate,teal,iron,steel,brass,copper,gold,aqua,voided,wire,pin} from './alloy.js'

// A cut of cloth or glass with smooth curvature across its seams. Use a
// common parameterisation for the outside surface and the piping attached
// to it. Hard edges, buckles, etc. stay on the rigid local joint as before.
export function cut(g,m,n,point,material,tag=0,reverse=true){
  const start=g.count,stride=m+1
  for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
    const u=i/m,t=j/n
    const pt=point(u,t)
    const right=point(min(1,u+.00037),t).sub(point(max(0,u-.00037),t))
    const up=point(u,min(1,t+.0005)).sub(point(u,max(0,t-.0005)))
    const normal=reverse?up.cross(right):right.cross(up)
    const color=typeof material==='function'?material(u,t):material
    const k=g.vertex(pt,normal.normalize(),color,tag+u,t)
    if(!i||!j)continue
    const a=k-stride-1,b=k-stride,c=k-1
    if(reverse)g.index.push(a,c,k,a,k,b)
    else g.index.push(a,b,k,a,k,c)
  }
  g.parts++
  return start
}
const compact=x=>Math.exp(-x*x)
const ripple=(phase,width)=>compact(sin(phase*PI)/width)
const ruffle=(a,t)=>t*3.24+.251*sin(a*2.-.713+t*2.1)+.283*sin(a-3.12+t*2.3)+.16*cos(4.*a+.8)
function shawl(u,t){
  const a=TAU*(u-.5),c=cos(a),s=sin(a)
  const front=max(0,c),back=max(0,-c)
  const hem=ruffle(a,t)
  const crease=.0061*sin(hem*TAU)-.011*ripple(hem,.672)+.0053*cos(hem*TAU*.561+.92)
  const drape=.0055*sin(6.*a+2.*t)+.00365*cos(9.*a-3.*t)
  const loosen=sin(PI*t)
  const shape=crease+loosen*drape+.013*loosen
  const roll=.024*pow(1.-loosen,4.)
  const y=.517+t*.185+.024*s+.014*cos(2.*a-1.86*t)
    -.094*front*(1.-t)*(.64+.36*c)+.031*back*(1.-t)-.022*cos(a+t*1.8)
  // Lift the hem over the tops of the sleeves. Keep the loose part
  // hanging down the breastplate and curl the seam under the knot.
  const tuck=pow(abs(s),1.571)*(1.-t)
  const x=s*(.229-t*.076+shape-roll-.012*tuck)
  const z=-.031-c*(.214-t*.078+shape-roll)+.028*t*back
  return v(x,y+.077*tuck*(1.-.27*s),z)
}
function crimson(u,t){
  const a=TAU*(u-.5),k=ruffle(a,t)
  const depth=ripple(k,.468)
  const contact=1.-.27*depth
  const mixed=tint(wine,verm,.471+.156*sin(2.*a-t*1.9)+.189*sin(k*TAU))
  const c=shade(mixed,.949+.051*cos(a*5.-t*9.)-.285*depth)
  c[6]=contact
  return c
}
export function collar(g){
  g.rod([0,.532,-.025],[0,.764,-.04],.109,wine,23,.096)
  cut(g,80,47,shawl,crimson,13)
  const seam=t=>Array.from({length:101},(_,i)=>{
    const a=TAU*(i/100-.5)
    return shawl(i/100,t).add(v(.0012*sin(a),-.0008,-.0012*cos(a)))
  })
  const hem=seam(.083)
  g.cable(hem,.0028,wine,5,false)
  for(let i=20;i<80;i+=2)g.rod(hem[i],hem[i].clone().lerp(hem[i+1],.857),.00307,woven,6)
  // Gather the fabric into an off-centre knot at the back of the neck.
  g.at([-.068,.62,.124],[.342,-.478,-.386],()=>{
    cut(g,31,22,(u,t)=>{
      const a=u*TAU,r=.046+.043*sin(PI*t)+.007*sin(3.*a+.421+t*4.7)+.006*cos(t*13.+a)
      return v(sin(a)*r,-.068+.151*t+.016*sin(2*a),-cos(a)*r*.799)
    },crimson,13)
  })
}

// Bias-cut section covering the chin. It moves under the hem of the helmet.
export function veil(g){
  cut(g,64,27,(u,t)=>{
    const a=TAU*(u-.5),s=sin(a),c=cos(a)
    const fold=.005*sin(13.3*t+.78*cos(a*3.)+1.21*s)-.006*ripple(t*2.7+.18*cos(a*2.0),.56)
    const bell=.037*sin(PI*t)+fold
    return v((.103+.013*t+bell)*s,-.113+.151*t+.019*s+.012*cos(2*a),-.038-c*(.112+.026*t+bell))
  },(u,t)=>shade(crimson(u,t),.848),13)
}
