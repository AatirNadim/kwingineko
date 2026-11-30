import test from 'node:test';
import assert from 'node:assert/strict';
import { createDosTouchInput } from './dosTouchInput.js';
import { touchProfiles } from '../data/touchControls.js';
import { retroGames } from '../data/games.js';
test('every game has a profile with valid inputs',()=>{
  for(const game of retroGames){
    const p=touchProfiles[game.id];assert.ok(p,game.id);
    for(const b of [...p.movement,...p.actions,...p.extra]){
      assert.ok(b.inputs.length);
      for(const i of b.inputs)assert.ok(Number.isInteger(i.code));
    }
  }
});
test('shared modifier stays held until last pointer releases',()=>{
  const events=[],a=createDosTouchInput({sendKeyEvent:(...v)=>events.push(v)});
  const k=code=>({type:'key',code});
  a.press(1,[k(342),k(263)]);a.press(2,[k(342),k(262)]);
  a.release(1);a.releaseAll();a.releaseAll();
  assert.deepEqual(events,[[342,true],[263,true],[262,true],[263,false],[262,false],[342,false]]);
});
test('mouse adapter releases buttons and forwards motion',()=>{
  const events=[],a=createDosTouchInput({sendMouseButton:(...v)=>events.push(v),sendMouseRelativeMotion:(...v)=>events.push(v)});
  a.press(1,[{type:'mouse',code:0}]);a.move(3,-2);a.releaseAll();
  assert.deepEqual(events,[[0,true],[3,-2],[0,false]]);
});
