import * as T from 'three'
import {v,max,min,clamp,sq} from './math.js'

// The static lamps have a world-space list per cell. This keeps the
// light field identical for the rider, the camera and reflected views.
// Only sources whose influence spheres touch a cell enter its list.
const edge=7
const width=512
export function lightField(points){
  const bounds=new T.Box3()
  const sources=points.map(({p,cold,hot,light,aperture})=>{
    const power=light??(hot?1.362:.911)
    const radius=5.021+power*4.13
    bounds.expandByPoint(p.clone().addScalar(radius)).expandByPoint(p.clone().addScalar(-radius))
    const code=(cold?-1:1)*(power+(aperture?4:0))
    return {p,code,radius,aperture}
  })
  if(!sources.length)bounds.set(v(),v(1,1,1))
  const base=bounds.min.clone().floor()
  const cells=bounds.max.clone().sub(base).divideScalar(edge).ceil()
  const [dx,dy,dz]=cells.toArray()
  const spans=new Map()
  let entries=0,maxLights=0
  for(let lamp of sources){
    const {p,code,radius,aperture}=lamp
    const data=aperture?[p.x,p.y,p.z,code,...aperture]:[p.x,p.y,p.z,code]
    const local=p.clone().sub(base)
    const [x0,y0,z0]=local.clone().addScalar(-radius).divideScalar(edge).floor().toArray()
    const [x1,y1,z1]=local.clone().addScalar(radius).divideScalar(edge).floor().toArray()
    for(let z=max(0,z0);z<=min(dz-1,z1);z++){
      for(let y=max(0,y0);y<=min(dy-1,y1);y++){
        for(let x=max(0,x0);x<=min(dx-1,x1);x++){
          const gap=(q,i)=>q-clamp(q,i*edge,i*edge+edge)
          const d=sq(gap(local.x,x))+sq(gap(local.y,y))+sq(gap(local.z,z))
          if(d>=radius*radius)continue
          const k=x+dx*(y+dy*z)
          if(!spans.has(k))spans.set(k,[])
          const group=spans.get(k)
          group.push(data)
          maxLights=max(maxLights,group.length)
          entries+=data.length/4
        }
      }
    }
  }
  const total=dx*dy*dz
  const height=Math.ceil((entries+total)/width)
  const rgba=new Float32Array(width*height*4)
  let offset=total
  for(const [cell,lights] of spans){
    rgba[4*cell]=offset
    rgba[4*cell+1]=lights.length
    for(const item of lights){
      rgba.set(item,offset*4)
      offset+=item.length/4
    }
  }
  const map=new T.DataTexture(rgba,width,height,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  return {map,cells,base,maxLights,entries}
}

export function lamplighter(e,env){
  const {map,cells,base,maxLights}=lightField(env.lamps)
  const {u}=e
  u.uLampGrid.value=map
  u.uLampBase.value.copy(base)
  u.uLampCells.value.copy(cells)
  env.maxLights=maxLights
  return (time,slot)=>{
    // The small dynamic array remains available to moving emitters.
    for(const site of env.sites){
      if(slot===8)break
      const p=site.eye.position
      const strength=.934+.066*Math.sin(time*2.144+site.index*2.613)+1.2*site.energy
      u.uLights.value[slot].set(p.x,p.y,p.z,.0059)
      u.uLightColor.value[slot++].set(10.3,6.34,2.27).multiplyScalar(strength)
    }
    while(slot<8)u.uLights.value[slot++].w=0
  }
}
