/* Two-hour time–station view. All station ordinates are schematic.
 * The run contains trip-indexed loads and network station queues. */
var drawMarey = (() => {
  const states = new WeakMap();
  const shortNames = {
    '12TH':'12th St / Oakland','19TH':'19th St / Oakland','16TH':'16th St Mission',
    '24TH':'24th St Mission', PCTR:'Pittsburg Center', PITT:'Pittsburg / Bay Pt',
    NCON:'North Concord', PHIL:'Pleasant Hill', PLZA:'El Cerrito Plaza',
    DELN:'El Cerrito del Norte', OAKL:'Oakland Airport', SFIA:'SFO Airport',
    MONT:'Montgomery St', POWL:'Powell St', CIVC:'Civic Center',
    MLBR:'Millbrae', BERY:'Berryessa', WARM:'Warm Springs', DUBL:'Dublin / Pleasanton',
    WDUB:'West Dublin', SSAN:'South SF'
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const num = n => Math.round(n).toLocaleString('en-US');
  const pad = n => String(n).padStart(2,'0');
  function clock(m) {
    m = Math.floor(m);
    return pad(Math.floor(m/60)%24) + ':' + pad(m%60) + (m>=1440 ? '⁺' : '');
  }
  function nearest(state, pos) {
    if (!pos) return null;
    let limit = state.touch ? 16 : 9, best = null;
    const [x,y] = pos;
    for (const p of state.paths) {
      if(x < p.x0-limit || x > p.x1+limit) continue;
      const dx = p.x1-p.x0, dy = p.y1-p.y0;
      const u = clamp(((x-p.x0)*dx + (y-p.y0)*dy) / (dx*dx+dy*dy || 1),0,1);
      const px = p.x0 + u*dx, py = p.y0 + u*dy;
      const d = Math.hypot(x-px,y-py);
      if (d < limit) {limit = d; best = {...p,x:px,y:py,minute:p.a+(p.b-p.a)*u};}
    }
    return best;
  }
  function attach(canvas) {
    const state = {paths:[], pos:null};
    const offset = e => {
      const r=canvas.getBoundingClientRect();
      return [e.clientX-r.left, e.clientY-r.top];
    };
    canvas.onpointermove = e => {
      if (e.pointerType==='touch') return;
      state.touch=false; state.pos=offset(e);
      paint(...state.args);
    };
    canvas.onpointerleave = () => {
      state.pos=null;
      canvas.style.cursor='default';
      paint(...state.args);
    };
    canvas.onclick = e => {
      state.touch=e.pointerType==='touch';
      const hit = nearest(state,offset(e));
      if (hit && state.args[3][hit.i]) {
        state.pos=null;
        state.args[7](hit.i,Math.round(hit.minute));
      }
    };
    states.set(canvas,state);
    return state;
  }
  function paint(canvas,D,run,caps,minute,line,selected,onPick) {
    const state=states.get(canvas)||attach(canvas);
    state.args=[canvas,D,run,caps,minute,line,selected,onPick];
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if (w<40 || h<90 || !run) return;
    const dpr=Math.min(3,window.devicePixelRatio||1);
    if (canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr);
    if (canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr);
    const c=canvas.getContext('2d');
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle='#0c1c2b'; c.fillRect(0,0,w,h);
    const mobile=w<565, compact=w<755, micro=w<405;
    const white='#edf7fc', subtle='#8aa5b7', bright='#cadee9', gold='#ffba77', mint='#50e2ce';
    const bg='#0c1c2b', muted='#526c7e';
    const top=mobile?64:69, bottom=h-(mobile?38:44);
    const left=mobile?(micro?48:57):compact?123:155;
    const right=w-(mobile?46:compact?62:88);
    const x0=clamp(minute-60,D.start,D.end-120);
    const x=t=>left+(t-x0)*(right-left)/120;
    const mono='"DM Mono",Consolas,monospace', sans='"DM Sans",Arial,sans-serif';
    const text=(t,a,b,col=bright,size=11,align='left',family=sans,bold=false,maxWidth=0)=>{
      c.fillStyle=col; c.font=(bold?'bold ':'')+size+'px '+family; c.textAlign=align; c.textBaseline='middle';
      if (maxWidth>0 && c.measureText(t).width>maxWidth) {
        while (t.length && c.measureText(t+'…').width > maxWidth) t=t.slice(0,-1);
        t+='…';
      }
      c.fillText(t,a,b);
    };
    const rule=(xa,ya,xb,yb,color,lw=1)=>{
      c.strokeStyle=color; c.lineWidth=lw;
      c.beginPath(); c.moveTo(xa,ya); c.lineTo(xb,yb); c.stroke();
    };
    const disk=(a,b,r,color)=>{
      c.beginPath(); c.arc(a,b,r,0,Math.PI*2); c.fillStyle=color; c.fill();
    };
    if (state.D!==D || state.line!==line) {
      state.line=line; state.D=D;
      state.trains=D.trips.map((t,i)=>({t,i})).filter(r=>r.t.l===line);
      if (!state.trains.length) {state.line=null;return;}
      // Use a complete station sequence even when many trips turn back early.
      // Normalize direction by position in that sequence, not direction_id.
      const longest=state.trains.reduce((a,b)=>a.t.s.length>=b.t.s.length?a:b).t;
      state.stations=[...new Set(longest.s)];
      if(longest.dir===0) state.stations.reverse();
      state.order=new Map(state.stations.map((s,j)=>[s,j]));
    }
    const stops=state.stations, order=state.order, stations=stops.length;
    const label=s=>shortNames[D.stops[s].id]||D.stops[s].name;
    const y=s=>top+order.get(s)*(bottom-top)/(stations-1);
    const row=(bottom-top)/(stations-1);
    const sz=clamp(row-2,8.6,mobile?10:12);
    const fy=mobile?18:21;
    const maxQ=Math.max(1,...stops.map(s=>run.q[s][Math.floor(minute)]));
    const qWidth=mobile?0:compact?12:29;
    const lineName=D.lines[line].name;
    const heading=mobile?lineName:lineName+' line';
    const labelSize=micro?10:mobile?11:12;
    const margin=mobile?10:17;
    disk(margin+4,fy,4.2,D.lines[line].color);
    text(heading,margin+15,fy,white,labelSize+1,'left',sans,true);
    const arrow=(a,b,sign,color)=>{
      rule(a,b-4*sign,a+10,b+4*sign,color,1.7);
      rule(a+10,b+4*sign,a+10,b-sign,color,1.7);
      rule(a+10,b+4*sign,a+5,b+4*sign,color,1.7);
    };
    const lx=mobile?Math.max(80,w*.255):left+3;
    const block=mobile?(w-lx-8)/2:compact?148:177;
    [stops[stations-1],stops[0]].forEach((s,k)=>{
      const col=k?gold:mint, a=lx+block*k;
      arrow(a,fy,k?-1:1,col);
      const name=line===0&&!k?'SFO / Millbrae':label(s);
      text(name,a+17,fy,col,labelSize,'left',sans,true,block-23);
    });
    const cancelled=state.trains.some(r=>!caps[r.i]);
    if (!compact) {
      const legend = cancelled?'Dashed = canceled   ·   Click a train to inspect':'Click a train to inspect';
      text(legend,w-margin,fy,subtle,11,'right',sans,false,w-margin-lx-2*block);
    }
    rule(0,fy*2-3,w,fy*2-3,'#284052');
    text(mobile?'Stop':'Station',margin,top-18,subtle,mobile?9:10);
    text(mobile?'Wait¹':'Waiting¹',w-margin,top-18,subtle,mobile?9:10,'right');
    const step=mobile?30:15;
    for(let tick=Math.ceil(x0/5)*5;tick<=x0+120;tick+=5) {
      const xx=x(tick), major=tick%step===0;
      const hour=tick%60===0;
      if (tick>=x0 && tick<=x0+120) {
        rule(xx,top-7,xx,bottom+7,hour?'#385468':major?'#253e52':'#162c3d');
        if (major) text(clock(tick),xx,bottom+19,hour?white:subtle,mobile?9:11,'center',mono);
      }
    }
    stops.forEach((s,j)=>{
      const yy=y(s), q=run.q[s][Math.floor(minute)];
      const terminal=j===0 || j===stations-1;
      rule(left,yy,right,yy,terminal?'#375468':'#1e3545');
      const visible=row>=10.5 || terminal || (j%2===0 && j<stations-2);
      if(!visible) return;
      if(!mobile) disk(left-7,yy,terminal?2.8:1.7,terminal?white:muted);
      const n=mobile?D.stops[s].id:label(s);
      text(n,margin,yy,terminal?white:bright,sz,'left',mobile?mono:sans,terminal&&!mobile,left-margin-12);
      if (qWidth>0) {
        rule(right+6,yy,right+6+qWidth,yy,'#20394b',3);
        rule(right+6,yy,right+6+qWidth*q/maxQ,yy,'#6c9ebc',3);
      }
      text(num(q),w-margin,yy,bright,Math.min(11,sz),'right',mono);
    });
    const now=x(minute);
    const tLabel=clock(minute);
    const tagW=mobile?40:52;
    const cx=clamp(now,left+tagW/2-6,right-tagW/2+6);
    c.fillStyle=white;
    c.beginPath(); c.roundRect(cx-tagW/2,top-27,tagW,17,4); c.fill();
    text(tLabel,cx,top-18.5,bg,mobile?10:11,'center',mono);
    rule(now,top-11,now,bottom+6,'#f3faff90',1.15);
    c.save(); c.beginPath(); c.rect(left-1,top-7,right-left+2,bottom-top+14); c.clip();
    const paths=state.paths=[], dots=[];
    const ordered=state.trains.filter(({t})=>t.a[0]<=x0+120 && t.d[t.s.length-1]>=x0);
    ordered.sort((a,b)=>(a.i===selected)-(b.i===selected));
    for (const {t,i} of ordered) {
      const isSelected=i===selected, active=caps[i]>0;
      const col=isSelected&&active?white:!active?'#8b96a3':order.get(t.s[0])<order.get(t.s[t.s.length-1])?mint:gold;
      const seg=(k,j,a,b)=>{
        const x1=x(b), xStart=x(a), y0=y(t.s[k]), y1=y(t.s[j]);
        c.lineTo(x1,y1);
        if (b<x0 || a>x0+120 || b<=a) return;
        paths.push({i,k,j,x0:xStart,x1,y0,y1,a,b,col});
        if (a<=minute && minute<b && active) dots.push({yy:y0+(minute-a)/(b-a)*(y1-y0),col,isSelected});
      };
      c.beginPath(); c.moveTo(x(t.a[0]),y(t.s[0]));
      for(let k=0;k<t.s.length;k++) {
        if (t.d[k]>t.a[k]) seg(k,k,t.a[k],t.d[k]);
        if (k+1<t.s.length) seg(k,k+1,t.d[k],t.a[k+1]);
      }
      c.lineJoin='round';
      if (isSelected) {c.strokeStyle='#061320';c.lineWidth=5;c.stroke();}
      c.setLineDash(active?[]:[3,4]);
      c.globalAlpha=active?(isSelected?1:0.83):0.58;
      c.lineWidth=isSelected?2.6:mobile?1.1:1.5;
      c.strokeStyle=col; c.stroke();
    }
    c.restore();
    dots.forEach(p=>{
      disk(now,p.yy,p.isSelected?6:4.3,bg);
      disk(now,p.yy,p.isSelected?4.4:3,p.col);
      disk(now,p.yy,1.2,bg);
    });
    if (!mobile) text('¹ All lines',w-margin,bottom+19,subtle,10,'right');
    else text('¹ All lines',w-5,h-6,subtle,8,'right');
    if (!paths.length) {
      const cx=(left+right)/2, cy=(top+bottom)/2;
      const banner=Math.min(226,right-left-4);
      c.fillStyle='#0c1c2bf0'; c.beginPath();
      c.roundRect(cx-banner/2,cy-15,banner,30,6); c.fill();
      text('No trains in this time window',cx,cy,bright,compact?10:12,'center',sans,false,banner-8);
    }
    const hit=nearest(state,state.pos);
    canvas.style.cursor=hit&&caps[hit.i]?'pointer':'default';
    if(!hit) return;
    const {i,k,j,x:px,y:py,col}=hit;
    const t=D.trips[i], live=caps[i]>0;
    const tw=Math.min(238,w-14), th=77;
    const a=clamp(px+tw+18<w?px+13:px-tw-13,7,w-tw-7);
    const b=clamp(py-th/2,8,h-th-8);
    disk(px,py,6,bg); disk(px,py,4,col);
    c.fillStyle='#081622'; c.strokeStyle='#49687b';
    c.beginPath(); c.roundRect(a,b,tw,th,8); c.fill(); c.stroke();
    const from=label(t.s[k]), to=label(t.s[j]);
    text('#'+t.id+'  →  '+label(t.s[t.s.length-1]),a+11,b+16,col,12,'left',sans,true,tw-20);
    text(k===j?from+'  ·  dwell':from+' → '+to,a+11,b+37,white,11,'left',sans,false,tw-20);
    const load=live?run.load[i][k]:0;
    text(clock(hit.minute)+'  '+(live?num(load)+' / '+num(caps[i])+' aboard':'Canceled'),a+11,b+58,bright,11,'left',mono);
  }
  return paint;
})();
