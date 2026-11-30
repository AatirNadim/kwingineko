// Adapter owns only virtual inputs. Reference counts keep shared modifiers held.
export function createDosTouchInput(ci) {
  const pointers = new Map();
  const held = new Map();
  const id = input => input.type + ':' + input.code;
  function send(input, down) {
    if (input.type === 'mouse') ci.sendMouseButton(input.code, down);
    else ci.sendKeyEvent(input.code, down);
  }
  function release(pointer) {
    const inputs = pointers.get(pointer);
    if (!inputs) return;
    pointers.delete(pointer);
    for (const input of [...inputs].reverse()) {
      const k = id(input), count = held.get(k);
      if (count > 1) held.set(k,count-1);
      else { held.delete(k); send(input,false); }
    }
  }
  return {
    press(pointer, inputs) {
      release(pointer);
      pointers.set(pointer,inputs);
      for (const input of inputs) {
        const k=id(input), count=held.get(k)||0;
        held.set(k,count+1);
        if (!count) send(input,true);
      }
    },
    release,
    releaseAll() { for (const pointer of [...pointers.keys()]) release(pointer); },
    move(dx,dy) { ci.sendMouseRelativeMotion(dx,dy); },
  };
}
