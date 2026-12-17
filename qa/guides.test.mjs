import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rng} from '../src/math.js'
import {wings,poseWings} from '../src/wings.js'

test('a quill never pulls out of either barrel or its ball joint, even during mixed shifts',()=>{
  const fixture={bind(){},bone(parent,position){
    const node=new T.Object3D()
    node.position.fromArray(position)
    parent.add(node)
    return node
  }}
  const pair=wings(fixture,new T.Object3D())
  const r=rng(257)
  let collar=10,overlap=10,coupling=10
  const p=new T.Vector3()
  for(let i=0;i<1600;i++){
    const fly=i%5===0?1:i%3===0?0:r()
    const climb=i%2?r()*(1-fly):0
    const fight=(i%9?r():1)*(1-climb-fly)
    poseWings(pair,.052*i,fly,climb,fight,r.range(-1,1),r(),r.range(-.32,.32),r(),
      i%2?[r(),r()]:null,r(),r())
    for(const w of pair){
      for(const {base,slide,tip,knuckle} of w.pins){
        const ball=base.position.distanceTo(p.set(knuckle,0,.063))
        coupling=Math.min(coupling,.104-ball)
        collar=Math.min(collar,.864-slide.position.x-.023)
        overlap=Math.min(overlap,.898-tip.position.x-.032)
        for(const b of [slide,tip]){
          if(b.position.x<0||b.position.y||b.position.z||b.quaternion.w!==1)assert.fail('guide axis')
        }
      }
    }
  }
  assert(coupling>.014,'vertical swivel reaches end stop')
  assert(collar>.09,'second stage off guide')
  assert(overlap>.085,'primary off guide')
})
