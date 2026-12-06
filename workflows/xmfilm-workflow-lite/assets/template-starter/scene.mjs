// Rebuilt from the visual structures of the OpenMotion/Hyperframes examples.
// See SOURCE.md. All animation values are functions of time for reliable seeking.
export const defaults = {
  template: 'decision-tree', width: 1280, height: 720, fps: 30, duration: 10,
  brand: '创作工作室', accent: '#635bff', title: '从一个想法，到一支成片',
  subtitle: '代码动画 · 真实素材 · 可编辑交付',
  labels: ['明确目标', '设计画面', '准备素材', '文字与图形', '场景与动效', '用户与网络', '剪辑与交付'],
  categories: ['一月', '二月', '三月', '四月', '五月', '六月'],
  values: [8, 12, 15, 11, 18, 22], lineValues: [2.1, 2.8, 3.2, 2.9, 3.8, 4.2],
  barLabel: '作品数', lineLabel: '平均评分', lineUnit: '分', source: '演示数据，仅展示模板效果',
  features: ['可编辑文字', '可复用场景', '素材自由组合'], cta: '让想法开始发生',
};
export function validate(raw) {
  const c = {...defaults, ...raw};
  if (!['decision-tree', 'nyt-graph', 'product-promo'].includes(c.template)) throw Error('Unsupported template');
  for (const key of ['width', 'height']) if (!Number.isInteger(c[key]) || c[key] < 360 || c[key] > 3840 || c[key] % 2) throw Error(`${key}: even integer 360..3840 required`);
  if (!Number.isInteger(c.fps) || c.fps < 1 || c.fps > 60) throw Error('fps must be 1..60');
  if (!Number.isFinite(c.duration) || c.duration < 6 || c.duration > 120) throw Error('duration must be 6..120');
  if (!/^#[\da-f]{6}$/i.test(c.accent)) throw Error('accent must be #RRGGBB');
  for (const key of ['brand','title','subtitle','source','barLabel','lineLabel','lineUnit','cta']) if (typeof c[key] !== 'string' || c[key].length > 160) throw Error(`${key}: text up to 160 characters required`);
  for (const [key, n] of [['labels',7],['features',3]]) if (!Array.isArray(c[key]) || c[key].length !== n || c[key].some(x=>typeof x!=='string'||x.length>40)) throw Error(`${key}: ${n} short labels required`);
  if (!Array.isArray(c.categories) || c.categories.length < 2 || c.categories.length > 8 || c.categories.some(x=>typeof x!=='string'||x.length>16)) throw Error('categories: 2..8 short labels required');
  for (const key of ['values','lineValues']) if (!Array.isArray(c[key]) || c[key].length !== c.categories.length || c[key].some(x=>!Number.isFinite(x)||x<0)) throw Error(`${key}: matching non-negative numbers required`);
  return c;
}
const esc = x => String(x).replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
const ease = x => 1-Math.pow(1-Math.max(0,Math.min(1,x)),3);
export function scene(raw) {
  const c=validate(raw), portrait=c.height>c.width, W=portrait?1080:1920, H=portrait?1920:1080;
  const nodes=[], animations=[]; let serial=0;
  const E=(tag,attrs={},children='')=>({tag,attrs,children});
  const add=(tag,attrs={},children='')=>{const e=E(tag,{id:`n${serial++}`,...attrs},children); nodes.push(e); return e;};
  const tween=(e,attr,from,to,start,duration=.7)=>{e.attrs[attr]=from;animations.push({id:e.attrs.id,attr,from,to,start:start*c.duration/10,duration:duration*c.duration/10});return e;};
  const enter=(e,t)=>tween(e,'opacity',0,1,t);
  const text=(s,x,y,size=32,fill='#182332',anchor='start',weight=500)=>add('text',{x,y,'font-size':size,fill,'text-anchor':anchor,'font-weight':weight},s);
  const fit=(s,max,width)=>Math.min(max,width/Math.max(1,Array.from(s).reduce((a,ch)=>a+(ch.charCodeAt(0)>255?1:.56),0)));
  const txt=(s,x,y,max,width,fill='#182332',anchor='start',weight=500)=>text(s,x,y,fit(s,max,width),fill,anchor,weight);
  const rect=(x,y,width,height,fill,rx=22,other={})=>add('rect',{x,y,width,height,fill,rx,...other});
  const dark=c.template==='product-promo', ink=dark?'#f8f9ff':'#182332', muted=dark?'#aeb5cf':'#697586';
  rect(0,0,W,H,dark?'#101323':c.template==='nyt-graph'?'#faf8f1':'#f4f5f8',0);
  const pad=portrait?76:130;
  text(c.brand,pad,portrait?110:90,28,muted);
  text(c.template==='decision-tree'?'01 / FLOW':c.template==='nyt-graph'?'02 / DATA':'03 / PRODUCT',W-pad,portrait?110:90,24,muted,'end');
  const headline=txt(c.title,pad,portrait?235:215,portrait?66:76,W-pad*2,ink,'start',700);
  enter(txt(c.subtitle,pad,portrait?300:278,32,W-pad*2,muted),.15);
  if(c.template==='decision-tree') {
    const coords=portrait?[[540,480],[290,760],[790,760],[290,1060],[290,1340],[790,1060],[790,1340]]:[[960,420],[520,620],[1400,620],[300,840],[740,840],[1180,840],[1620,840]];
    const bw=portrait?350:380,bh=portrait?136:118;
    const colors=['#fff1b8','#d6f3e1','#ffe0c9','#dfdcff','#cee9ff','#f7d5e3','#ddedbd'];
    const parents=portrait?[0,0,1,3,2,5]:[0,0,1,1,2,2];
    for(let i=1;i<7;i++){
      const [x1,y1]=coords[parents[i-1]], [x2,y2]=coords[i], mid=(y1+y2)/2;
      const e=add('path',{d:`M${x1} ${y1+bh/2} V${mid} H${x2} V${y2-bh/2}`,fill:'none',stroke:'#9ca7b8','stroke-width':4,pathLength:1,'stroke-dasharray':1});
      tween(e,'stroke-dashoffset',1,0,i<3?1.1:2.5+(i-3)*.22,.65);
    }
    coords.forEach(([x,y],i)=>{
      const at=i===0?.35:i<3?1.55+(i-1)*.18:2.95+(i-3)*.22;
      enter(rect(x-bw/2,y-bh/2,bw,bh,colors[i],20,{stroke:'#152033','stroke-opacity':.08,'stroke-width':2}),at);
      enter(txt(c.labels[i],x,y+11,36,bw-44,ink,'middle',600),at+.08);
    });
    const [cx,cy]=coords[6];
    enter(rect(cx-bw/2-8,cy-bh/2-8,bw+16,bh+16,'none',25,{stroke:c.accent,'stroke-width':4}),6);
    const cursor=add('svg',{x:W-100,y:H-140,width:60,height:70,overflow:'visible'},[E('path',{d:'M0 0L8 43L19 31L33 49L43 42L29 25L46 22Z',fill:c.accent,stroke:'white','stroke-width':3})]);
    tween(cursor,'x',W-100,cx+bw/2-35,5,1);tween(cursor,'y',H-140,cy+25,5,1);
    enter(txt('每一步，都保留修改的余地',W/2,portrait?1660:990,30,W-2*pad,muted,'middle'),6.4);
  } else if(c.template==='nyt-graph') {
    const left=pad+55,right=W-pad-60,top=portrait?530:410,bottom=portrait?1440:875,ch=bottom-top;
    const max=Math.max(...c.values,1)*1.22,lmax=Math.max(...c.lineValues,1)*1.25,n=c.categories.length,step=(right-left)/n,bw=step*.48;
    rect(pad,portrait?375:330,22,22,'#384455',3);text(c.barLabel,pad+36,portrait?395:350,26,muted);
    rect(pad+240,portrait?383:338,40,5,c.accent,0);text(c.lineLabel,pad+300,portrait?395:350,26,muted);
    for(let i=0;i<=4;i++){const y=bottom-ch*i/4;enter(add('line',{x1:left-30,y1:y,x2:right+20,y2:y,stroke:'#d4d7d9','stroke-width':1.5}),.3+i*.1);text((max*i/4).toFixed(0),left-42,y+7,22,muted,'end');text((lmax*i/4).toFixed(1),right+38,y+7,22,c.accent);}
    const points=[];
    c.categories.forEach((label,i)=>{
      const x=left+step*(i+.5),h=c.values[i]/max*ch,ly=bottom-c.lineValues[i]/lmax*ch;
      const bar=rect(x-bw/2,bottom,bw,0,'#384455',5);tween(bar,'height',0,h,1+i*.3,1);tween(bar,'y',bottom,bottom-h,1+i*.3,1);
      enter(text(String(c.values[i]),x,h>60?bottom-h+40:bottom-h-16,28,h>60?'#ffffff':ink,'middle',600),2+i*.3);
      txt(label,x,bottom+55,28,step-8,muted,'middle');points.push([x,ly]);
    });
    const d=points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
    const line=add('path',{d,fill:'none',stroke:c.accent,'stroke-width':5,pathLength:1,'stroke-dasharray':1});tween(line,'stroke-dashoffset',1,0,3.5,2.5);
    points.forEach(([x,y],i)=>{enter(add('circle',{cx:x,cy:y,r:7,fill:c.accent}),3.5+i/(n-1)*2.5);enter(text(`${c.lineValues[i]}${c.lineUnit}`,x,y-24,27,c.accent,'middle',600),3.7+i/(n-1)*2.5);});
    enter(txt(c.source,pad,portrait?1690:1005,25,W-pad*2,muted),6.5);
  } else {
    const panelX=pad,panelY=portrait?420:355,panelW=W-pad*2,panelH=portrait?860:500;
    enter(rect(panelX,panelY,panelW,panelH,'#1c2238',28,{stroke:'#39415f','stroke-width':2}),.7);
    enter(rect(panelX,panelY,panelW,55,'#292f49',28),.7);
    ['#ff847c','#ffd47c','#78dfb4'].forEach((col,i)=>enter(add('circle',{cx:panelX+32+i*25,cy:panelY+28,r:6,fill:col}),.8));
    const center=W/2;
    enter(txt(c.brand,center,panelY+155,50,panelW-100,'#ffffff','middle',700),1.15);
    const button=rect(center-150,panelY+205,300,65,c.accent,15);enter(button,1.5);
    enter(txt('一起开始创作',center,panelY+249,27,270,'white','middle',600),1.7);
    c.features.forEach((f,i)=>{
      const cw=portrait?panelW-100:(panelW-120)/3,cx=portrait?panelX+50:panelX+35+i*(cw+25),cy=portrait?panelY+325+i*145:panelY+320;
      enter(rect(cx,cy,cw,portrait?110:135,'#303954',18),3.5+i*.35);
      enter(text(`0${i+1}`,cx+25,cy+38,22,'#94a0ca'),3.6+i*.35);
      enter(txt(f,cx+25,cy+83,32,cw-50,'#ffffff','start',600),3.7+i*.35);
    });
    const cursor=add('svg',{x:W,y:H,width:70,height:75,overflow:'visible'},[E('path',{d:'M0 0L9 49L22 34L42 42L48 31L29 23L44 9Z',fill:'#8be1ce',stroke:'#101323','stroke-width':3})]);
    tween(cursor,'x',W,center+110,2,1);tween(cursor,'y',H,panelY+240,2,1);
    const cursor2=add('svg',{x:-80,y:H,width:70,height:75,overflow:'visible'},[E('path',{d:'M0 0L9 49L22 34L42 42L48 31L29 23L44 9Z',fill:'#ffb6b4',stroke:'#101323','stroke-width':3})]);
    tween(cursor2,'x',-80,panelX+panelW*.65,3.2,1.2);tween(cursor2,'y',H,panelY+panelH-50,3.2,1.2);
    enter(txt('创意、素材与协作，在同一个画面里',center,portrait?1435:925,30,W-pad*2,muted,'middle'),5.3);
    enter(txt(c.cta,center,portrait?1580:1000,portrait?58:44,W-pad*2,'#ffffff','middle',700),7);
  }
  // Apply the selected palette and entrance to this same editable scene on all engines.
  const {theme, effect} = c;
  const headingY = headline.attrs.y;
  if (effect === 'fade-in') enter(headline, 0);
  if (effect === 'slide-up') tween(headline, 'y', headingY+58, headingY, 0, .8);
  if (effect === 'slide-in') tween(headline, 'x', pad-105, pad, 0, .8);
  if (effect === 'line-draw') {
    const rule = add('line', {x1:pad,y1:headingY+16,x2:W-pad,y2:headingY+16,stroke:c.accent,'stroke-width':4,pathLength:1,'stroke-dasharray':1});
    tween(rule,'stroke-dashoffset',1,0,.1,1.1);
  }
  if (effect === 'focus-ring') {
    const ring = add('rect', {x:pad-20,y:headingY-80,width:W-pad*2+40,height:98,rx:12,fill:'none',stroke:c.accent,'stroke-width':4});
    tween(ring,'opacity',1,0,.2,1.4);
  }
  const shades = {'#101323':theme.paper,'#faf8f1':theme.paper,'#f4f5f8':theme.paper,
    '#182332':theme.ink,'#f8f9ff':theme.ink,'#697586':theme.muted,'#aeb5cf':theme.muted,
    '#1c2238':theme.panel,'#292f49':theme.panel,'#303954':theme.panel,'#39415f':theme.ink,
    '#384455':theme.ink,'#94a0ca':theme.muted};
  for(const node of nodes){
    const attrs=node.attrs;
    if(node.tag==='text'){
      if(attrs.fill==='#ffffff' && dark) attrs.fill=theme.ink;
      if(attrs.fill==='white' && dark) attrs.fill=theme.buttonInk;
      if(attrs.fill==='#182332' && c.template==='decision-tree' && attrs['text-anchor']==='middle' && attrs['font-weight']===600) attrs.fill='#181818';
    }
    for(const key of ['fill','stroke']) if(Object.hasOwn(shades,attrs[key])) attrs[key]=shades[attrs[key]];
    if(attrs.rx && attrs.fill!=='none') attrs.rx=theme.radius;
  }
  headline.attrs['font-family']=theme.font;
  return {width:W,height:H,nodes,animations};
}
export function markup(raw,time=0) {
  const s=scene(raw), updates=new Map();
  for(const a of s.animations){if(!updates.has(a.id))updates.set(a.id,{});updates.get(a.id)[a.attr]=a.from+(a.to-a.from)*ease((time-a.start)/a.duration);}
  const render=e=>`<${e.tag} ${Object.entries({...e.attrs,...updates.get(e.attrs.id)}).map(([k,v])=>`${k}="${esc(v)}"`).join(' ')}>${Array.isArray(e.children)?e.children.map(render).join(''):esc(e.children)}</${e.tag}>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 ${s.width} ${s.height}" style="font-family:Arial,'Microsoft YaHei','Noto Sans CJK SC',sans-serif">${s.nodes.map(render).join('')}</svg>`;
}
