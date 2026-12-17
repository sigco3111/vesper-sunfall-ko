import { Vector3, Quaternion, Matrix4, Euler } from 'three'

export const { sin, cos, sqrt, abs, min, max, atan2, exp, floor, ceil, hypot, pow, PI } = Math
export const TAU = PI*2, HALF = PI*.5
export const clamp = (v,lo=0,hi=1)=> min(hi,max(lo,v))
export const mix = (a,b,t) => a+(b-a)*t
export const damp = (a,b,speed,dt) => mix(a,b,1-exp(-speed*dt))
export const angle = a => atan2(sin(a),cos(a))
export const rotateTo = (a,b,t) => a+angle(b-a)*t
export const smooth = (a,b,t) => { t=clamp((t-a)/(b-a));return t*t*(3-2*t) }
export const pulse = t => sin(clamp(t)*PI)
export const repeat = (t,period=1) => t-period*floor(t/period)
export const sq = x => x*x
export const v = (x=0,y=0,z=0) => new Vector3(x,y,z)
export const UP=v(0,1,0), EAST=v(1,0,0), SOUTH=v(0,0,1), NORTH=v(0,0,-1)
export const quat = (x=0,y=0,z=0,order='XYZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order))
export const basis = (x,y,z) => new Matrix4().makeBasis(x,y,z)
export function rng(seed=1){
  let a=seed|0
  const r=()=>{
    a=a+0x6D2B79F5|0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
  r.range=(a,b)=>a+(b-a)*r()
  r.choice=list=>list[floor(r()*list.length)]
  r.sign=()=>r()<.5?-1:1
  return r
}
export function hash(x,z){
  let n=(Math.imul(x,1597334677)^Math.imul(z,3812015801))|0
  n=Math.imul(n^n>>>16,0x7feb352d)
  n=Math.imul(n^n>>>15,0x846ca68b)
  return ((n^n>>>16)>>>0)/4294967296
}
// Fast seeded, seamless value noise for repeatable topography and population masks.
const lut = new Float32Array(512*512)
const random=rng(33592)
for(let i=0;i<lut.length;i++) lut[i]=random()*2-1
export function noise(x,z) {
  let i=floor(x), j=floor(z)
  x-=i;z-=j
  x=x*x*(3-2*x); z=z*z*(3-2*z)
  const a=(j&511)*512,b=((j+1)&511)*512
  const c=i&511,d=(i+1)&511
  return mix(mix(lut[a+c],lut[a+d],x),mix(lut[b+c],lut[b+d],x),z)
}
export function fbm(x,z,n=4,gain=.5) {
  let val=0,s=.6
  for(let i=0;i<n;i++) {
    val+=s*noise(x,z)
    const u=x
    x=u*1.72+z*1.19+2.56
    z=z*1.72-u*1.19-9.32
    s*=gain
  }
  return val
}
export function lineDistance(x,z,ax,az,bx,bz) {
  const dx=bx-ax,dz=bz-az
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))
  return hypot(x-ax-dx*t,z-az-dz*t)
}
export function segment(a,b){
  const dir=b.clone().sub(a).normalize()
  const x=v().crossVectors(abs(dir.y)>.98 ? EAST : UP,dir).normalize()
  const y=v().crossVectors(dir,x)
  return basis(x,y,dir).setPosition(a)
}
