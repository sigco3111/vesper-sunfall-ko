// Solve natural cubic splines using one tridiagonal system per channel.
// Positive shutter time and continuous position, velocity and acceleration
// in every channel, including the speed ramps.
function spline(knots){
  const n=knots.length
  const a=knots.map(r=>r[0])
  const w=knots[0].length-1
  const coeff=Array.from({length:w},(_,j)=>{
    const y=knots.map(r=>r[j+1])
    const k=new Float64Array(n),c=new Float64Array(n)
    for(let i=1;i<n-1;i++){
      const h=a[i]-a[i-1],l=a[i+1]-a[i]
      const diag=2*(l+h)-h*c[i-1]
      c[i]=l/diag
      k[i]=(6*((y[i+1]-y[i])/l-(y[i]-y[i-1])/h)-h*k[i-1])/diag
    }
    for(let i=n-2;i>=1;i--)k[i]-=c[i]*k[i+1]
    return {y,k}
  })
  return t=>{
    let i=0
    while(i<n-2&&t>a[i+1])i++
    const h=a[i+1]-a[i],u=(t-a[i])/h,v=1-u
    const r=(v*v-1)*v*h*h/6,b=(u*u-1)*u*h*h/6
    return coeff.map(({y,k})=>v*y[i]+u*y[i+1]+r*k[i]+b*k[i+1])
  }
}
const S=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function compose({data},rails=require('./rail.cjs')){
  const path=spline(rails.rail),physics=spline(rails.pace),D=Math.PI/180
  // Ground, suspension, and boom have different inertia. Filter on both
  // sides of a timestamp to carry through the leap and anticipate landings.
  const smooth=(s,t,sigma)=>{
    const lo=Math.max(0,Math.floor(t-sigma*3)),hi=Math.min(data.length-1,Math.ceil(t+sigma*3))
    let out=[0,0,0],den=0
    for(let i=lo;i<=hi;i++){
      const w=Math.exp(-.5*((i-t)/sigma)**2)
      den+=w
      for(let j=0;j<3;j++)out[j]+=data[i][s+j]*w
    }
    return out.map(a=>a/den)
  }
  const view=t=>{
    const [tick]=physics(t),[r,deg,h,x,y,z,fov,bank,lens]=path(t)
    const slow=S(12,13.5,t)*(1-S(15.7,17.25,t))
    const fly=S(38,41,t)
    const carriage=smooth(0,tick,12.9-4.37*slow+fly*1.5)
    const subject=smooth(0,tick,6.5-2.2*slow)
    const eye=[carriage[0]+r*Math.sin(deg*D),carriage[1]+h,carriage[2]+r*Math.cos(deg*D)]
    const aim=[subject[0]+x,subject[1]+y,subject[2]+z]
    const glass=1-S(.16,2.34,t),face=S(2.77,3.74,t)*(1-S(4.59,5.678,t))
    if(glass||face){
      const ref=glass?[23,2.491,2.247,-1.074]:[26,.183,2.894,-.113]
      const a=smooth(ref[0],tick,6)
      for(let i=0;i<3;i++)aim[i]+=(a[i]-ref[i+1])*(glass+face)*.91
    }
    return [tick,...eye,...aim,fov,bank*D,Math.max(0,lens)]
  }
  return view
}
module.exports={compose,spline}
if(require.main===module){
 const info=require('../../artifacts/dawn.json')
 const view=compose(info)
 let last,dir,lastq,max=0,mint=9,maxt=0,speed=0,peak=0,index=0
 const T=require('three')
 for(let j=0;j<=4800;j++){
   let t=j/60
   let [tick,x,y,z,a,b,c,fov,roll,lens]=view(t)
   const eye=new T.Vector3(x,y,z),aim=new T.Vector3(a,b,c)
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,aim,new T.Vector3(0,1,0)))
   if(last){
     const dt=(tick-last)*.6
     if(dt<0)throw Error('Reversed time at '+t)
     mint=Math.min(mint,dt);maxt=Math.max(maxt,dt)
     const rate=q.angleTo(lastq)/Math.PI*180*60
     speed=Math.max(speed,eye.distanceTo(dir)*60)
     if(rate>peak){peak=rate;index=t}
     max=Math.max(max,rate)
     if(j%300===0)console.log('through',t,'peak degrees per second',max.toFixed(2),'dolly speed',speed.toFixed(2),'m/s')
     if(j%300===0)speed=max=0
   }
   last=tick;dir=eye;lastq=q
 }
 console.log({mint,maxt,peak,index})
}
