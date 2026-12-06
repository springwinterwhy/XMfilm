import React from 'react';
import {cut} from 'openfilm/workbench/cut';
import {readMotion,declared,withDeclarations} from '@openfilm/film/page';

const h = React.createElement;
const curves = [
  ['平滑', [0.25, 0.1, 0.25, 1]], ['减速', [0, 0, 0.2, 1]],
  ['加速', [0.8, 0, 1, 1]], ['缓入缓出', [0.4, 0, 0.2, 1]],
  ['回弹', [0.175, 0.885, 0.32, 1.275]], ['线性', [0, 0, 1, 1]]
];
function curvePath([a,b,c,d]) {
  return ['M 2 45 C', 2+96*a, 45-32*b+',', 2+96*c, 45-32*d+', 98 13'].join(' ');
}
function Inspector({cut: state}) {
  const selection = state.clips[0];
  const clip = state.film?.tracks.flatMap(t => t.clips).find(c => c.id === selection?.id);
  if (!clip) return null;
  return h(Controls, {key: clip.id, state, selection, clip});
}
function Controls({state, selection, clip}) {
  const length = (selection.endMs-selection.startMs)/1000;
  const [curve, setCurve] = React.useState(0);
  const [prop, setProp] = React.useState('scale');
  const [start, setStart] = React.useState('100');
  const [end, setEnd] = React.useState('112');
  const [duration, setDuration] = React.useState(String(Math.min(1,length)));
  const storedBlur = /--xm-blur:\s*([\d.]+)px/.exec(clip.style || '');
  const [strength, setStrength] = React.useState(storedBlur ? String(Math.round(Number(storedBlur[1])*5*1920/(state.film.stage?.w || 1920))) : '15');
  const [message, say] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const saved = readMotion(clip, state.film.keyframes)[prop] || [];
  const first = saved[0], second = saved[1];
  React.useEffect(()=>{
    if(!first || first.t!==0 || !second) {
      setCurve(0);setStart(prop==='scale'?'100':'0');setEnd(prop==='scale'?'112':'100');
      setDuration(String(Math.min(1,length)));return;
    }
    const ease=(first.ease||'linear').replace(/\s+/g,'');
    const found=ease==='linear'?5:curves.findIndex(([,p])=>'cubic-bezier('+p.join(',')+')'===ease);
    setCurve(found);setStart(String(Number((first.v*100).toFixed(3))));
    setEnd(String(Number((second.v*100).toFixed(3))));setDuration(String(second.t));
  },[prop,first?.t,first?.v,first?.ease,second?.t,second?.v,length]);
  React.useEffect(()=>{setStrength(storedBlur?String(Math.round(Number(storedBlur[1])*5*1920/(state.film.stage?.w||1920))):'15');},[storedBlur?.[1],state.film.stage?.w]);
  async function apply(change) {
    setBusy(true);
    try { const err = await cut.edit([change]); say(err || '已应用，可撤销'); }
    catch (err) {say(err.message);}
    finally {setBusy(false);}
  }
  function motion() {
    const t = Number(duration), a = Number(start)/100, b = Number(end)/100;
    if (!start.trim() || !end.trim() || ![a,b,t].every(Number.isFinite) || t<=0 || t>length+.00001 ||
        Math.min(a,b)<0 || (prop==='opacity' && Math.max(a,b)>1)) return say('请检查起止值和时长，时长须在片段范围内。');
    if(curve<0)return say('请选择要应用的曲线。');
    const keys = readMotion(clip, state.film.keyframes);
    const ease = curve===5 ? 'linear' : 'cubic-bezier('+curves[curve][1].join(', ')+')';
    keys[prop] = [{t:0,v:a,ease},{t,v:b},...(keys[prop]||[]).filter(k=>k.t>t)];
    return apply({clip:clip.id,prop:'motion',value:keys});
  }
  function blur() {
    const style=clip.style || '';
    const token='blur(var(--xm-blur, 0px))';
    const filter=declared(style,'filter') || '';
    const important=/\\s*!important\\s*$/i.test(filter);
    const prior=filter.replace(/\\s*!important\\s*$/i,'').replace(token,'').trim();
    const base=prior==='none'?'':prior;
    const intensity=Number(strength),width=state.film.stage?.w||1920;
    const effects=[base,intensity>0?token:''].filter(Boolean).join(' ');
    // OpenFilm stores the animation name first in its shorthand. Serializing the
    // whole style through the DOM reorders it and discards native keyframes.
    const value=withDeclarations(style,{
      '--xm-blur':intensity>0?Number((intensity/5*width/1920).toFixed(3))+'px':null,
      filter:effects?effects+(important?' !important':''):null
    });
    return apply({clip:clip.id,prop:'style',value});
  }
  const number=(label,value,fn,step)=>h('label',null,label,h('input',{type:'number',value,step,onChange:e=>fn(e.target.value)}));
  return h('div',{className:'xm-controls'},
    h('h3',null,'动效曲线'),
    h('div',{className:'xm-curves'},curves.map(([label,points],i)=>h('button',{key:label,type:'button','aria-pressed':i===curve,onClick:()=>setCurve(i)},
      h('svg',{viewBox:'0 0 100 50','aria-hidden':true},h('path',{d:curvePath(points),fill:'none',stroke:'currentColor',strokeWidth:2.5})),label))),
    h('label',null,'动画属性',h('select',{value:prop,onChange:e=>{setProp(e.target.value);setStart(e.target.value==='scale'?'100':'0');setEnd(e.target.value==='scale'?'112':'100');}},h('option',{value:'scale'},'缩放'),h('option',{value:'opacity'},'不透明度'))),
    number('起点 %',start,setStart,'1'),number('终点 %',end,setEnd,'1'),number('从片头起的时长（秒）',duration,setDuration,'0.01'),
    h('button',{className:'xm-action',disabled:busy,onClick:motion},'应用动效曲线'),
    h('h3',null,'画面模糊'),h('label',null,'强度 '+strength,h('input',{type:'range',min:0,max:100,value:strength,onChange:e=>setStrength(e.target.value)})),
    h('button',{className:'xm-action',disabled:busy,onClick:blur},'应用模糊'),
    h('div',{role:'status'},message));
}
cut.inspector.add({plugin:'cut',id:'xmfilm',title:'XMfilm 效果',when:clips=>clips.length===1 && clips[0].kind!=='sound',Section:Inspector});
const style=document.createElement('style');
style.textContent='[data-desktop-offer]{display:none!important}div:has(>[data-desktop-offer])::before{content:"XMfilm";font:700 15px Segoe UI,sans-serif;letter-spacing:.02em;color:#79cebb;margin:0 6px}.xm-controls{padding:12px;display:grid;gap:8px;color:inherit;font:inherit}.xm-controls h3{font-size:14px;margin:6px 0}.xm-controls label{display:flex;align-items:center;justify-content:space-between;gap:8px}.xm-controls input,.xm-controls select,.xm-controls button{font:inherit;color:inherit;background:var(--panel,#30333a);border:1px solid #78838d70;border-radius:5px;padding:4px 6px}.xm-controls input[type=number]{width:6em}.xm-controls input[type=range]{width:55%}.xm-curves{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.xm-curves svg{display:block;width:100%;height:26px}.xm-curves button[aria-pressed=true],.xm-controls .xm-action{border-color:#509e98;color:#85ddcf}.xm-controls [role=status]{min-height:1.3em}';
document.head.append(style);
const title=document.querySelector('title');
function brand(){
  const current=title.textContent || '';
  const name=current.replace(/\bOpenFilm(?: Studio)?\b/gi,'XMfilm');
  const next=name.includes('XMfilm')?name:('XMfilm · '+name);
  if(current!==next)title.textContent=next;
}
brand(); new MutationObserver(brand).observe(title,{childList:true,subtree:true,characterData:true});
