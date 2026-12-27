let a:AudioContext, buf:AudioBuffer
export function ctx() {
  if (!a) { a=new AudioContext(); buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate); const d=buf.getChannelData(0); let l=0; for (let i=0;i<d.length;i++) { const w=Math.random()*2-1; l=(l+w*.02)/1.02; d[i]=l*2.5+w*.15 } }
  if (a.state!=='running') a.resume()
  return a
}
// binubuksan ang audio sa unang pindot (kailangan sa mobile)
for (const e of ['pointerdown','keydown','touchend','click']) addEventListener(e,()=>ctx())
const env = (v:number,dur:number,at:number) => { const g=ctx().createGain(), t=a.currentTime+at; g.gain.setValueAtTime(.001,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.001,t+dur); g.connect(a.destination); return g }
export function tone(f:number,dur:number,v:number,at=0,type:OscillatorType='triangle',to=f) { const g=env(v,dur,at), o=a.createOscillator(), t=a.currentTime+at; o.type=type; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(to,t+dur); o.connect(g); o.start(t); o.stop(t+dur) }
export function burst(f:number,dur:number,v:number,type:BiquadFilterType='lowpass') { const g=env(v,dur,0), s=a.createBufferSource(), q=a.createBiquadFilter(); s.buffer=buf; q.type=type; q.frequency.value=f; s.connect(q).connect(g); s.start(0,Math.random()); s.stop(a.currentTime+dur) }
export function loop(f:number,engine=false) {
  ctx(); const g=a.createGain(), q=a.createBiquadFilter(), s:any = engine ? a.createOscillator() : a.createBufferSource()
  if (engine) { s.type='sawtooth'; s.frequency.value=70 } else { s.buffer=buf; s.loop=true }
  q.frequency.value=f; g.gain.value=0; s.connect(q).connect(g).connect(a.destination); s.start()
  return { set:(v:number)=>g.gain.setTargetAtTime(v,a.currentTime,.1), stop:()=>{ s.stop(); g.disconnect() } }
}
