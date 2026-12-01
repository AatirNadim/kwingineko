// js-dos 8.5.3 key identifiers (not DOM keyCode or DOS scan codes).
export const K = Object.freeze({
  UP:265, DOWN:264, LEFT:263, RIGHT:262, CTRL:341, ALT:342,
  SHIFT:340, RSHIFT:344, SPACE:32, ENTER:257, ESC:256, TAB:258,
  HOME:268, END:269, PGUP:266, PGDN:267, F1:290, F10:299,
  KP0:320, KP1:321, KP2:322, KP3:323, KP4:324, KP5:325,
  KP6:326, KP7:327, KP8:328, KP9:329, KPMINUS:333, KPPLUS:334,
});
const key = name => K[name] ?? (/^[A-Z0-9\[\]]$/.test(name) ? name.charCodeAt(0) : (()=>{throw new Error('Unknown DOS key: '+name)})());
const button = (label, ...keys) => ({label, inputs:keys.map(k=>({type:'key',code:key(k)}))});
const pad = (up='UP',left='LEFT',down='DOWN',right='RIGHT') => [
  button('↑',up),button('←',left),button('↓',down),button('→',right)
];
const weapons = count => Array.from({length:count},(_,i)=>button('Weapon '+(i+1),String(i+1)));
const menu = [button('Enter','ENTER'),button('Esc','ESC')];
const fire = button('Fire','CTRL');
const use = button('Use','SPACE');
const strafe = [button('Strafe L','ALT','LEFT'),button('Strafe R','ALT','RIGHT')];
const mouse = (label,code)=>({label,inputs:[{type:'mouse',code}]});
// Primary and secondary are explicit UX choices, not inferred from array position.
const profile = (movement, primary, secondary=[], options={}) => ({
  movement, primary, secondary:[...secondary,...menu], ...options
});
const fps = (run,count,secondary=[]) => profile(pad(),
  [fire,use,button('Run',run),...strafe], [...weapons(count),...secondary]);
export const touchProfiles = {
  doom: fps('SHIFT',5,[button('Map','TAB')]),
  w3d: fps('RSHIFT',4),
  pop2: profile(pad('KP8','KP4','KP5','KP6'),[
    button('Jump L','KP7'),button('Jump R','KP9'),button('Grab / step','SHIFT'),
    button('Sword / strike','CTRL'),button('Parry','KP8'),button('Sheathe','KP5')]),
  descent: profile(pad(),[
    button('Thrust','A'),button('Reverse','Z'),button('Primary','CTRL'),button('Secondary','SPACE'),
    button('Bank L','Q'),button('Bank R','E'),button('Slide L','KP1'),button('Slide R','KP3'),
    button('Slide up','KPPLUS'),button('Slide down','KPMINUS')],
    [button('Flare','F'),button('Bomb','B'),button('Map','TAB'),...weapons(5),
      ...['6','7','8','9','0'].map(n=>button('Weapon '+n,n))]),
  simcity2000: profile([], [mouse('Left click',0),mouse('Right click',1)],[],{pointer:true}),
  jetpack: profile(pad(),[button('Thrust','ALT'),button('Phase','CTRL')],
    [button('Start','S'),button('Pause','F10'),button('Help','F1')]),
  mario: profile(pad(),[button('Jump','ALT'),button('Run','CTRL'),button('Fire','SPACE')]),
  duke3d: profile(pad(),[fire,use,button('Jump','A'),button('Crouch','Z'),...strafe],
    [button('Run','SHIFT'),...weapons(6),button('Map','TAB'),button('Look up','PGUP'),button('Look down','PGDN'),
      button('Aim up','HOME'),button('Aim down','END'),button('Inventory','ENTER'),button('Prev item','['),button('Next item',']')]),
};
