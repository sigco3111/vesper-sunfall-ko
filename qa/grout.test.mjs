import assert from 'node:assert/strict'
import {test} from 'node:test'
import {v} from '../src/math.js'
import {Forge,paint} from '../src/forge.js'
import {paving,groutField} from '../src/paving.js'

function bed(){
  const g=new Forge()
  for(const x of [-1.26,.21]){
    const y=(a,b)=>[a,1+.14*a-.183*b,b]
    g.quad(y(x,0),y(x,2),y(x+1.08,2),y(x+1.08,0),paint(0x434a32))
  }
  // Underside projects over the gap, but must not contribute.
  g.quad([-.21,.53,0],[.21,.53,0],[.21,.53,1],[-.21,.53,1],paint(0x321e64))
  return g
}

test('the paving lookup and the soil field agree on both sides of a narrow joint',()=>{
  const g=bed(),sample=paving(g),field=groutField(g)
  const n=v(.912,.219,0)
  assert.equal(sample(0,.23,.11,n),.11)
  assert.equal(n.x,.912)
  for(const x of [-.47,.682]){
    for(const z of [.16,1.9]){
      assert(Math.abs(sample(x,z,.21,n)-(1+.14*x-.183*z))<1.e-5)
      assert(n.distanceTo(v(-.14,1,.183).normalize())<1.e-5)
      assert.equal(field.near(x,z),1)
      assert.equal(sample(x,z,2),2)
    }
  }
  assert(field.near(.14,.43)>field.near(.061,.43))
  assert(field.near(.061,.43)>field.near(0,.43))
  assert(field.near(0,.43)<.76)
  assert.equal(field.near(7,.42),0)
  assert.equal(field.near(Infinity,0),0)
})
