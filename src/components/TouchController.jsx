import { useEffect, useRef, useState } from 'react';
import { touchProfiles } from '../data/touchControls.js';

export default function TouchController({ gameId, input, enabled, controls = [] }) {
  const profile = touchProfiles[gameId];
  const [active,setActive] = useState({});
  const [panel,setPanel] = useState(null);
  const [touch,setTouch] = useState(false);
  const track = useRef(new Map());
  useEffect(()=>{
    const media=window.matchMedia('(any-pointer: coarse)');
    const update=()=>setTouch(media.matches);
    update(); media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);
  useEffect(()=>{
    const reset=()=>{input?.releaseAll();track.current.clear();setActive({});};
    reset();
    window.addEventListener('blur',reset);
    document.addEventListener('visibilitychange',reset);
    return ()=>{window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);input?.releaseAll();track.current.clear();};
  },[input,enabled,touch,gameId]);
  if (!touch || !profile) return null;
  const ready=enabled && !!input;
  const primary=profile.actions.slice(0,4);
  const secondary=[...profile.actions.slice(4),...profile.extra];
  const togglePanel=name=>{input?.releaseAll();track.current.clear();setActive({});setPanel(old=>old===name?null:name);};
  const release=e=>{
    input?.release(e.pointerId);
    setActive(old=>{const next={...old};delete next[e.pointerId];return next;});
  };
  const renderButton=(b,i)=>(
    <button key={b.label} type="button" disabled={!ready}
      aria-label={b.label}
      onPointerDown={e=>{
        if(!ready || e.button!==0)return;
        e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
        input.press(e.pointerId,b.inputs);
        setActive(old=>({...old,[e.pointerId]:b.label}));
      }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onContextMenu={e=>e.preventDefault()}
      className={'min-h-[44px] min-w-[44px] touch-none select-none border px-2 py-1 font-mono text-[10px] font-bold disabled:opacity-40 '+(Object.values(active).includes(b.label)?'border-lime bg-lime/20 text-lime':'border-[#444639] bg-[#292a25] text-yellow')}
      style={i!==undefined?{gridColumn:[2,1,2,3][i],gridRow:[1,2,2,2][i]}:undefined}>
      {b.label}
    </button>
  );
  return <section aria-label="Touch game controller" className="shrink-0 border-t border-line bg-[#1e1f1c] p-2 font-mono">
    <div className="mb-2 flex items-center justify-between gap-2 text-[10px] text-lime">
      <span>TOUCH CONTROLS {ready?'// READY':'// WAITING'}</span>
      <div className="flex gap-1">
        <button type="button" className="min-h-[44px] border border-line px-2 text-yellow" aria-expanded={panel==='more'} onClick={()=>togglePanel('more')}>MORE</button>
        <button type="button" className="min-h-[44px] border border-line px-2 text-yellow" aria-expanded={panel==='keys'} onClick={()=>togglePanel('keys')}>KEYS</button>
      </div>
    </div>
    <div className="flex items-start justify-between gap-2">
      {profile.pointer ? <div aria-label="Mouse touchpad" className="min-h-[100px] flex-1 touch-none select-none border border-line bg-black/30 p-3 text-center text-xs text-muted"
        onPointerDown={e=>{if(!ready)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);track.current.set(e.pointerId,[e.clientX,e.clientY]);}}
        onPointerMove={e=>{const prev=track.current.get(e.pointerId);if(!ready||!prev)return;input.move(e.clientX-prev[0],e.clientY-prev[1]);track.current.set(e.pointerId,[e.clientX,e.clientY]);}}
        onPointerUp={e=>track.current.delete(e.pointerId)} onPointerCancel={e=>track.current.delete(e.pointerId)} onLostPointerCapture={e=>track.current.delete(e.pointerId)}>
        DRAG TO MOVE MOUSE
      </div>:<div className="grid shrink-0 grid-cols-3 gap-1">{profile.movement.map(renderButton)}</div>}
      <div className="grid flex-1 grid-cols-2 gap-1">{primary.map(b=>renderButton(b))}</div>
    </div>
    {panel==='more'&&<div className="mt-2 grid max-h-[30dvh] grid-cols-3 gap-1 overflow-y-auto overscroll-contain">{secondary.map((b,i)=><div key={i}>{renderButton(b)}</div>)}</div>}
    {panel==='keys'&&<div className="mt-2 max-h-[30dvh] overflow-y-auto overscroll-contain border border-line p-2 text-[11px] text-muted"><p className="mb-2 text-lime">KEYBOARD REFERENCE</p><dl className="grid gap-2">{controls.map((ctrl,i)=><div key={i} className="flex flex-wrap justify-between gap-x-3"><dt className="text-yellow">{ctrl.key}</dt><dd>{ctrl.action}</dd></div>)}</dl></div>}
  </section>;
}
