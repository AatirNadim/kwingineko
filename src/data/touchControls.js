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
const fps = (run, count, extra=[]) => ({
  movement:pad(), actions:[button('Fire','CTRL'),button('Use','SPACE'),button('Run',run),
    button('Strafe L','ALT','LEFT'),button('Strafe R','ALT','RIGHT'),...extra],
  extra:[...weapons(count),...menu]
});
const mouse = (label,code)=>({label,inputs:[{type:'mouse',code}]});
export const touchProfiles = {
  doom: {...fps('SHIFT',5),extra:[...weapons(5),button('Map','TAB'),...menu]},
  w3d: fps('RSHIFT',4),
  pop2: {movement:pad('KP8','KP4','KP5','KP6'),actions:[
    button('Jump L','KP7'),button('Jump R','KP9'),button('Grab / step','SHIFT'),
    button('Sword / strike','CTRL'),button('Parry','KP8'),button('Sheathe','KP5')],
    extra:menu},
  descent: {movement:pad(),actions:[button('Thrust','A'),button('Reverse','Z'),
    button('Primary','CTRL'),button('Secondary','SPACE'),button('Bank L','Q'),button('Bank R','E'),
    button('Slide L','KP1'),button('Slide R','KP3'),button('Slide up','KPPLUS'),button('Slide down','KPMINUS')],
    extra:[button('Flare','F'),button('Bomb','B'),button('Map','TAB'),...weapons(5),
      ...['6','7','8','9','0'].map(n=>button('Weapon '+n,n)),...menu]},
  simcity2000:{pointer:true,movement:[],actions:[mouse('Left click',0),mouse('Right click',1)],extra:menu},
  jetpack:{movement:pad(),actions:[button('Thrust','ALT'),button('Phase','CTRL')],
    extra:[button('Start','S'),button('Pause','F10'),button('Help','F1'),...menu]},
  mario:{movement:pad(),actions:[button('Jump','ALT'),button('Run','CTRL'),button('Fire','SPACE')],extra:menu},
  duke3d:{...fps('SHIFT',6,[button('Jump','A'),button('Crouch','Z')]),
    extra:[...weapons(6),button('Map','TAB'),button('Look up','PGUP'),button('Look down','PGDN'),
      button('Aim up','HOME'),button('Aim down','END'),button('Inventory','ENTER'),button('Prev item','['),button('Next item',']'),...menu]},
};
