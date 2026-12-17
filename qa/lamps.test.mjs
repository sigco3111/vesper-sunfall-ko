import assert from 'node:assert/strict'
import {test} from 'node:test'
import {v,rng} from '../src/math.js'
import {lightField} from '../src/lamps.js'

function lookup({base,cells,map},pos){
  const {data}=map.image
  const {x,y,z}=pos.clone().sub(base).divideScalar(7).floor()
  if(x<0||x>=cells.x||y<0||y>=cells.y||z<0||z>=cells.z)return []
  const start=4*(x+cells.x*(y+cells.y*z))
  const group=[]
  let offset=data[start]*4
  for(let i=0;i<data[start+1];i++){
    const p=v().fromArray(data,offset)
    const code=data[offset+3]
    offset+=4
    const window=Math.abs(code)>3
    const aperture=window?Array.from(data.slice(offset,offset+4)):null
    if(window)offset+=4
    const light=Math.abs(code)-(window?4:0)
    if(p.distanceTo(pos)<5.021+light*4.13)group.push([p.toArray(),code<0,light,aperture])
  }
  return group
}

test('each light stays in the shader list across cell boundaries, including variable size window records',()=>{
  const r=rng(2271)
  const int=(a,b)=>Math.floor(r.range(a,b+1))
  const lamps=Array.from({length:180},(_,i)=>({
    p:v(int(-31,42),int(-13,18),int(-42,49)),
    cold:!!(i%2),light:(i%4+1)/4,
    aperture:i%3?null:[1,0,1.5,1.125]
  }))
  const grid=lightField(lamps)
  assert(grid.map.image.height>2)
  for(let i=0;i<1200;i++){
    const pos=v(7*int(0,14)+[0,.001,-.001][i%3],r.range(-15,52),r.range(-6,108)).add(grid.base)
    const expected=lamps.filter(({p,light})=>p.distanceTo(pos)<5.021+light*4.13)
      .map(({p,cold,light,aperture})=>[p.toArray(),cold,light,aperture])
    assert.deepEqual(lookup(grid,pos),expected)
  }
  assert.deepEqual(lookup(lightField([]),v()),[])
})
