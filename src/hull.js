import {v,abs,min,max,mix,clamp,hypot,smooth} from './math.js'
import {saddleback} from './saddleback.js'

// Stations in keel space. The last datum is the height where the curling
// armour turns in towards the deck, not the height of the centreline.
const stations=[
  [-33.034,4.37,1.28],[-31.01,6.248,3.599],[-25.32,8.376,4.612],
  [-21.02,9.553,4.677],[-17.21,11.263,4.915],[-14.101,11.186,5.329],
  [-11.463,12.119,5.465],[-7.857,11.897,5.193],[-4.308,11.527,4.332],
  [1.991,10.651,4.259],[10.521,9.33,4.211],[16.712,8.567,4.221],
  [20.912,5.681,3.241],[26.266,4.687,3.664],[32.193,3.438,5.042],
  [38.9,3.01,7.269],[40.1,2.68,7.141]
]

function section(z){
  let i=1
  while(i<stations.length-1&&stations[i][0]<z)i++
  const [a,x,h]=stations[i-1],[b,y,k]=stations[i]
  const t=clamp((z-a)/(b-a))
  return {w:mix(x,y,t),height:mix(h,k,t)}
}

export function shellContact(g,land,center,bearing){
  const deck=saddleback(g,v(center.x-54,0,center.z-36),96,66)
  const body=land.addBox(center.x,center.z,12.229,40.141,center.y+8.832,
    center.y-9,'The Tidebearer',bearing)
  const {s,c}=body
  // Blend the tangent over about one foot span. A traverse then slides
  // through adjacent stations without changing latch or yaw abruptly.
  body.profile=(x,z)=>{
    const dx=x-center.x,dz=z-center.z
    const u=dx*c-dz*s,w=dz*c+dx*s
    const {w:span,height}=section(w)
    const rise=(section(w+.616).w-section(w-.616).w)/1.232
    const scale=1/hypot(1,rise)
    const side=(abs(u)-span)*scale,cap=max(stations[0][0]-w,w-stations.at(-1)[0])
    let r=0,t=0,d=max(side,cap)
    if(side>0&&cap>0){
      r=side*(Math.sign(u)||1)
      t=cap*Math.sign(w)
      d=hypot(side,cap)
    }else if(side>cap){
      r=Math.sign(u)||1
      t=-rise
    }else t=Math.sign(w)
    const n=v(r*c+t*s,0,t*c-r*s).normalize()
    return {n,d,rim:height+center.y}
  }
  body.contour=(solid,x,z,tread)=>{
    const {d,rim}=body.profile(x,z)
    if(!solid&&d>.113)return -500
    const y=deck(null,x,z,tread)
    if(d>=0)return rim
    if(tread&&y>center.y-1.73)return y
    if(y<center.y-1.73)return rim
    return mix(rim,y,smooth(0,-1.513,d))
  }
}
