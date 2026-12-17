import {min,max,abs,floor,ceil,mix,clamp} from './math.js'

// Rasterize the upper surfaces of a large walkable shell once. Exclude
// overhangs like the antlers. They have their own obstruction volumes.
// Keep the unfiltered plate heights for individual claw contacts.
const density=10,low=-500
const here=(n,w)=>clamp(n,0,w-1)
function raster(pos,index,skip,at,w,h){
  const a=new Float32Array(w*h).fill(low)
  let part=0
  for(let k=0;k<index.length;k+=3){
    if(part<skip.length&&k>=skip[part][0]){
      k=skip[part++][1]-3
      continue
    }
    const i=index[k]*3,j=index[k+1]*3,l=index[k+2]*3
    const x=(pos[i]-at.x)*density,z=(pos[i+2]-at.z)*density,y=pos[i+1]
    const u=(pos[j]-pos[i])*density,v=(pos[j+2]-pos[i+2])*density,dy=pos[j+1]-y
    const r=(pos[l]-pos[i])*density,t=(pos[l+2]-pos[i+2])*density,dh=pos[l+1]-y
    const D=u*t-v*r
    if(abs(D)<.004)continue
    const left=max(0,ceil(x+min(0,u,r))),right=min(w-1,floor(x+max(0,u,r)))
    const begin=max(0,ceil(z+min(0,v,t))),end=min(h-1,floor(z+max(0,v,t)))
    for(let row=begin;row<=end;row++){
      const fa=t/D,fb=-v/D
      let x1=((left-x)*t-(row-z)*r)/D,x2=((row-z)*u-(left-x)*v)/D
      let off=row*w+left
      for(let m=left;m<=right;m++){
        if(x1>=-.00001&&x2>=-.00001&&x1+x2<=1.00001)a[off]=max(a[off],y+x1*dy+x2*dh)
        off++;x1+=fa;x2+=fb
      }
    }
  }
  return a
}

// A one-sided filter closes cracks and rounds the transition to a raised
// rib. Limit its range so the back of the neck still has a climbable lip.
function mass(a,w,h){
  const b=new Float32Array(a),d=new Float32Array(a.length)
  function sweep(count,total,along,stride){
    for(let i=0;i<total;i++){
      const off=i*stride
      let peak=low
      for(let j=0;j<count;j++){
        const k=off+j*along
        peak=peak<=b[k]||peak-b[k]>3.37?b[k]:peak-.108
        b[k]=max(peak,b[k])
      }
      peak=low
      for(let j=count-1;j>=0;j--){
        const k=off+j*along
        peak=peak<=b[k]||peak-b[k]>3.37?b[k]:peak-.108
        b[k]=max(peak,b[k])
      }
    }
  }
  sweep(w,h,1,w);sweep(h,w,w,1)
  // Average a small patch around the suspension datum. Samples across
  // the edge of a cantilever or a sudden drop carry no weight.
  function patch(from,to,count,total,along,stride){
    const radius=6
    for(let i=0;i<total;i++){
      const off=i*stride
      for(let j=0;j<count;j++){
        const k=off+j*along,p=from[k]
        if(p===low){to[k]=low;continue}
        let weight=0,sum=0
        for(let t=-radius;t<=radius;t++){
          const q=from[off+here(j+t,count)*along]
          if(abs(p-q)>1.64)continue
          const wt=radius+1-abs(t)
          weight+=wt;sum+=wt*q
        }
        to[k]=sum/weight
      }
    }
  }
  patch(b,d,w,h,1,w);patch(d,b,h,w,w,1)
  patch(b,d,w,h,1,w);patch(d,b,h,w,w,1)
  return b
}

export function saddleback(g,at,width,depth){
  const w=width*density,h=depth*density
  const rigid=raster(g.pos,g.index.data,g.ignore,at,w,h)
  const frame=mass(rigid,w,h)
  return (s,x,z,individual)=>{
    const u=(x-at.x)*density,r=(z-at.z)*density
    const i=floor(u),j=floor(r)
    if(i<0||i>=w-1||j<0||j>=h-1)return s?s.y:low
    const field=individual?rigid:frame
    const k=i+j*w
    const a=field[k],b=field[k+1],c=field[k+w],d=field[k+w+1]
    let top
    if(max(a,b,c,d)-min(a,b,c,d)<.619)top=mix(mix(a,b,u-i),mix(c,d,u-i),r-j)
    else top=field[k+(u-i<.5?0:1)+(r-j<.5?0:w)]
    if(!s)return top
    return top<max(s.base+.31,s.y-6.68)?s.y:top
  }
}
