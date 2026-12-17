import {test} from 'node:test'
import assert from 'node:assert/strict'
import {runs} from './chase.mjs'
test('the chase camera sweeps around a release without a cut, snap or sudden zoom',()=>{
  for(const entry of runs(true)){
    const {name,worst:w}=entry
    assert(w.rotation.value<2.,name+' orientation step '+w.rotation.value+' at '+w.rotation.index)
    assert(w.translation.value<.424,name+' position discontinuity')
    assert(w.jerk.value<.337,name+' change of camera velocity')
    assert(w.proximity.value<.213,name+' camera entered the mount')
  }
})
