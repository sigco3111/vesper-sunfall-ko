import * as T from 'three'
import {FALLS,spillDepth,DROP_RATES} from './land.js'
import {abs,clamp,damp,exp,floor,max,min,noise,repeat,smooth,sq,v} from './math.js'

// A horizontal strip per waterfall. The vertical coordinate identifies a parcel
// of the stream moving over the lip. A sparse list visits only disturbed texels.
const COLS=112,ROWS=256,STRIDE=COLS*FALLS.length
const makePoint=(joint,x,y,z,r)=>({joint,local:v(x,y,z),pos:v(),r})
export class Spill {
  constructor(engine,beast){
    this.e=engine
    this.rig=beast.rig
    this.levels=new Float32Array(this.rig.bones.length)
    this.dampness=0
    this.pixels=new Uint8Array(STRIDE*ROWS)
    this.indices=[]
    const map=this.map=new T.DataTexture(this.pixels,STRIDE,ROWS,T.RedFormat)
    map.wrapT=T.RepeatWrapping
    map.magFilter=map.minFilter=T.LinearFilter
    map.needsUpdate=true
    engine.u.uSlipMap.value=map
    const {head,trunk,wings,legs}=beast
    const points=this.points=[
      makePoint(trunk,0,.19,.97,1.23),makePoint(trunk,0,.12,-.697,1.43),
      makePoint(trunk,0,1.283,.023,.766),makePoint(head.skull,0,.084,-.38,.985)
    ]
    for(const l of legs)points.push(makePoint(l.paw,0,0,-.14,.57))
    for(const {arms,hook} of wings){
      for(const segment of arms){
        points.push(makePoint(segment,.17,0,.136,.88),makePoint(segment,1.07,-.092,.679,.914))
      }
      points.push(makePoint(hook,.663,0,0,.52))
    }
  }
  clear(){
    this.levels.fill(0);this.dampness=0
    this.pixels.fill(0);this.indices.length=0
    this.map.needsUpdate=true
    this.e.u.uSlipActive.value=0
  }
  stamp(idx,u,t,rx,ry,strength){
    const fx=(idx+u)*COLS-.5,fy=repeat(t)*ROWS-.5
    const left=max(idx*COLS,Math.ceil(fx-rx)),right=min((idx+1)*COLS-1,floor(fx+rx))
    const {pixels,indices}=this
    for(let j=Math.ceil(fy-ry);j<=fy+ry;j++){
      const off=(j&(ROWS-1))*STRIDE
      const dy=sq((j-fy)/ry)
      for(let i=left;i<=right;i++){
        const f=dy+sq((i-fx)/rx)
        if(f>=1)continue
        const power=Math.round(255*strength*smooth(1.,.124,f))
        const index=off+i
        if(power<=pixels[index])continue
        if(pixels[index]===0)indices.push(index)
        pixels[index]=power
      }
    }
  }
  tick(dt,time,s,fx){
    const {pixels,indices,levels}=this
    const dirty=indices.length>0
    if(dirty){
      let k=0
      const loss=max(1,Math.round(dt*391))
      for(const idx of indices){
        // Retire a parcel once it has flowed into the basin, before the
        // periodic texture coordinate can carry it back over the lip.
        const b=repeat((floor(idx/STRIDE)+.5)/ROWS+time*DROP_RATES[floor((idx%STRIDE)/COLS)])
        pixels[idx]=b<.036?0:max(0,pixels[idx]-loss)
        if(pixels[idx])indices[k++]=idx
      }
      indices.length=k
    }
    let contact=0,centre=0,prepared=false
    const {x,y,z}=s.p
    const speed=clamp(s.vel.length()/38.)
    let scattered=0
    for(let idx=0;idx<FALLS.length;idx++){
      const [cx,cz,width,h]=FALLS[idx]
      if(abs(z-cz)>16||y>h+7||abs(x-cx)>.81*width+8.3)continue
      if(!prepared){
        for(const p of this.points)p.pos.copy(p.local).applyMatrix4(p.joint.matrixWorld)
        prepared=true
      }
      for(let n=0;n<this.points.length;n++){
        const {pos,r}=this.points[n]
        if(pos.y>h+.22||pos.y<.22)continue
        const b=Math.sqrt((h+.241-pos.y)/(h+3.))
        if(b<.051)continue
        const span=width*(1.+.193*b)
        const u=.5+(pos.x-cx)/span
        if(u<-.03||u>1.03)continue
        const warp=noise(u*8.84,idx)
        const flow=cz+spillDepth(b,warp,0,width)
        const distance=abs(pos.z-(flow+.37*b))
        if(distance>r+1.+b)continue
        const amount=(1.-smooth(r*.461+.329,r+.891+b,distance))*smooth(0.,.096,min(u,1-u)+.043)
        if(amount<=.022)continue
        const radius=(r+.178)*(.851+speed*.228)
        const length=clamp(.947*radius/((h+3.)*2.*b),.009,.036)
        this.stamp(idx,u,b-time*DROP_RATES[idx],COLS*radius/span,ROWS*length,amount)
        contact=max(contact,amount)
        if(n<4)centre=max(centre,amount)
        // Leave beads on the actual panels passing through this sheet. The
        // film stays with those panels through a complete reconfiguration.
        const threshold=sq(r+.87)
        for(const bone of this.rig.bones){
          const a=bone.matrixWorld.elements
          if(sq(a[12]-pos.x)+sq(a[13]-pos.y)+sq(a[14]-pos.z)<threshold)
            levels[bone.idInRig]=max(levels[bone.idInRig],amount)
        }
        if(scattered>=6||fx.r()>.64*amount+.297*speed)continue
        scattered++
        const p=pos.clone();p.y+=r*.662
        fx.jet(p,s.vel,amount,speed)
      }
    }
    s.spray=damp(s.spray,contact,contact>.16?23.:5.6,dt)
    s.downpour=damp(s.downpour,centre,centre>.16?13.:5.21,dt)
    if(dirty||indices.length)this.map.needsUpdate=true
    this.e.u.uSlipActive.value=indices.length>0?1:0
    if(!contact&&!s.water&&!this.dampness)return
    const dry=exp(-dt*(.313+.35*speed))
    let most=0,drips=0
    for(const bone of this.rig.bones){
      const a=bone.matrixWorld.elements,k=bone.idInRig
      let wet=levels[k]*dry
      if(s.water){
        const level=.521+1.827*speed
        wet=max(wet,.844*(1.-smooth(.264,level,a[13]-y)))
      }
      levels[k]=wet<.012?0:wet
      most=max(most,levels[k])
      if(!s.water&&wet>.23&&drips<3&&fx.r()<dt*(.42+.419*speed)*wet){
        drips++
        fx.drip(v(a[12],a[13]-.098,a[14]),s.vel,wet)
      }
    }
    this.dampness=most
  }
  draw(){
    // Reuse one padding component of each affine joint matrix. The vertex
    // shader unpacks it before skinning. The rig's own transforms stay intact.
    const data=this.rig.texture.image.data
    for(let i=0;i<this.levels.length;i++)data[i*16+3]=this.levels[i]
  }
}
