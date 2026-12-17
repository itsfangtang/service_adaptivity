/* Local equirectangular view in ground kilometres, with a cached shoreline. */
function makeNetwork(cv, tip, pickStation, pickTrain) {
  const xy=([lon,lat])=>[(lon+122.25)*88,(37.78-lat)*111.2];
  const st=D.stops.map(s=>xy([s.lon,s.lat]));
  const paths=D.segments.map(seg=>{
    const p=seg.map(xy), dist=[0];
    for(let k=1;k<p.length;k++) dist.push(dist[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));
    return {p,dist,len:dist.at(-1)};
  });
  const physical=new Map(), position=[];
  D.trips.forEach(tr=>tr.g.forEach((seg,k)=>{
    const a=tr.s[k],b=tr.s[k+1],key=[Math.min(a,b),Math.max(a,b)].join(':');
    if(!physical.has(key))physical.set(key,{seg,a,b,ls:new Set()});
    let group=physical.get(key);
    group.ls.add(tr.l);position[seg]=[group,group.a===a?1:-1];
  }));
  const world=coast.map(poly=>poly.map(xy));
  const bg=document.createElement('canvas'), b=bg.getContext('2d'), c=cv.getContext('2d');
  let W,H,ratio,scale,cx,cy,dirty=true,line=-1,home='core',last=null,hover=null,pts=[],current,focus;
  const project=([x,y])=>[W/2+(x-cx)*scale,H/2+(y-cy)*scale];
  function preset(name){
    home=name;
    if(home==='all'){cx=10.3;cy=10.5;scale=Math.max(1,Math.min((W-102)/61,(H-134)/71));}
    else {cx=W>600?-1:-3;cy=-1.2;scale=Math.max(1,Math.min((H-55)/37,(W-48)/43));}
    dirty=true;
  }
  function resize(){
    const w=cv.clientWidth,h=cv.clientHeight,r=Math.min(2,window.devicePixelRatio||1);
    if(w!==W||h!==H||r!==ratio){
      ratio=r;W=w;H=h;cv.width=bg.width=W*r;cv.height=bg.height=H*r;
      c.setTransform(r,0,0,r,0,0);b.setTransform(r,0,0,r,0,0);
      if(home)preset(home);dirty=true;
    }
  }
  function track(group,l){const lines=[...group.ls].sort();return (lines.indexOf(l)-(lines.length-1)/2)*Math.max(2.8,Math.min(scale*.31,4.6));}
  function strokePath(ctx,p,off=0){
    ctx.beginPath();
    for(let i=0;i<p.length;i++){
      const u=p[Math.max(i-1,0)],v=p[Math.min(i+1,p.length-1)],dx=v[0]-u[0],dy=v[1]-u[1],d=Math.hypot(dx,dy)||1;
      let [x,y]=project(p[i]);ctx.lineTo(x-off*dy/d,y+off*dx/d);
    }ctx.stroke();
  }
  function background(){
    dirty=false;
    b.fillStyle='#092237';b.fillRect(0,0,W,H);
    let shapes=new Path2D();
    for(let p of world){
      let [x,y]=project(p[0]);shapes.moveTo(x,y);
      for(let i=1;i<p.length;i++)shapes.lineTo(...project(p[i]));
      shapes.closePath();
    }
    b.lineJoin='round';b.lineCap='round';
    for(let w of [15,7,2]){b.lineWidth=w;b.strokeStyle=w===2?'#41607388':'#1c607927';b.stroke(shapes)}
    b.fillStyle='#17384a';b.fill(shapes);
    b.save();b.clip(shapes);
    // A subtle drafting grid is decorative only.
    const step=scale>21?2:scale<7?10:5;
    b.strokeStyle='#628ea31e';b.lineWidth=.8;b.beginPath();
    let [ox,oy]=project([0,0]);let dx=scale*step;
    for(let x=ox%dx;x<W;x+=dx){b.moveTo(x,0);b.lineTo(x,H)}
    for(let y=oy%dx;y<H;y+=dx){b.moveTo(0,y);b.lineTo(W,y)}
    b.stroke();
    for(let x=ox%dx;x<W;x+=dx)for(let y=oy%dx;y<H;y+=dx){b.fillStyle='#5a8fa638';b.fillRect(x-1,y-1,2,2)}
    b.restore();
    // Schematic bridge references. Trains use the GTFS paths exclusively.
    const bridges=[[[-122.478,37.807],[-122.479,37.833]],[[-122.393,37.786],[-122.366,37.811],[-122.354,37.818],[-122.318,37.824],[-122.302,37.827]],[[-122.337,37.935],[-122.421,37.94],[-122.478,37.945]],[[-122.262,37.568],[-122.239,37.579],[-122.121,37.619]],[[-122.148,37.486],[-122.113,37.506],[-122.064,37.535]]];
    b.strokeStyle='#61839977';b.lineWidth=1.7;b.setLineDash([4,4]);bridges.forEach(p=>strokePath(b,p.map(xy)));b.setLineDash([]);
    b.textAlign='center';b.textBaseline='middle';
    let geo=[[-122.516,37.73,'SAN FRANCISCO'],[-122.211,37.818,'OAKLAND'],[-122.224,37.899,'BERKELEY'],[-122.517,37.934,'MARIN'],[-122.072,37.676,'HAYWARD'],[-122.014,37.553,'FREMONT'],[-122.015,37.951,'CONCORD'],[-121.913,37.331,'SAN JOSE'],[-122.303,37.538,'SAN MATEO'],[-121.755,37.802,'EAST BAY'],[-122.642,37.709,'P A C I F I C   O C E A N',-.92],[-122.286,37.681,'SAN FRANCISCO BAY',.5]];
    if(scale<8)geo=geo.filter((el,i)=>[0,3,7,9,10,11].includes(i));
    for(let [lon,lat,name,angle] of geo){
      let [x,y]=project(xy([lon,lat]));if(x<name.length*4.2+18||x>W-name.length*4.2-18||y<14||y>H-14)continue;
      if(name==='SAN FRANCISCO')x-=scale>8?20:40;
      b.save();b.translate(x,y);b.rotate(angle||0);b.fillStyle=angle?'#56859b':'#7596a6a8';b.font=(scale<8?'10px':'11px')+' "DM Sans"';b.letterSpacing=scale<8?'1.2px':'2px';b.fillText(name,0,0);b.restore()
    }
    const width=Math.min(4,Math.max(2.3,scale*.28));
    for(let pass of [0,1,2])for(let group of physical.values()){
      let p=paths[group.seg].p;
      if(pass===0){b.strokeStyle='#061825';b.lineWidth=group.ls.size*(width+.6)+3;strokePath(b,p);continue}
      for(let l of group.ls){
        if(pass===1&&l===line||pass===2&&l!==line)continue;
        b.lineWidth=width+(line===l?1.2:0);b.strokeStyle=D.lines[l].color+(line<0||line===l?'ed':'38');
        strokePath(b,p,track(group,l))
      }
    }
  }
  function dot(ctx,x,y,r,fill,outline,w=1){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
    if(outline){ctx.strokeStyle=outline;ctx.lineWidth=w;ctx.stroke()}
  }
  function at(j,t){
    const a=D.trips[j];if(t<a.a[0]||t>=a.a.at(-1))return;
    let k=0;while(k<a.g.length-1&&t>=a.a[k+1]) k++;
    const seg=a.g[k],path=paths[seg],{p,len,dist}=path;
    let f=Math.min(1,Math.max(0,(t-a.d[k])/(a.a[k+1]-a.d[k])));
    // Small acceleration and braking intervals preserve the exact stop times.
    f=f<.1?f*f/.18:f>.9?1-(1-f)**2/.18:(f-.05)/.9;
    const z=f*len;
    let i=1;while(i<dist.length-1&&dist[i]<z)i++;
    const u=p[i-1],v=p[i],g=(z-dist[i-1])/(dist[i]-dist[i-1]||1);
    const angle=Math.atan2(v[1]-u[1],v[0]-u[0]);
    let [x,y]=project([u[0]+g*(v[0]-u[0]),u[1]+g*(v[1]-u[1])]);
    const [group,sign]=position[seg],off=track(group,a.l)*sign+Math.min(3.6,scale*.21);
    return {x:x-Math.sin(angle)*off,y:y+Math.cos(angle)*off,angle,k};
  }
  function train(o,selected){
    const {x,y,angle,l}=o;
    const factor=(selected?1.42:1)*Math.max(.74,Math.min(1.35,scale/15));
    c.save();c.translate(x,y);c.rotate(angle);c.scale(factor,factor);
    if(selected){c.shadowColor='#64f4cf';c.shadowBlur=13}
    c.fillStyle=selected?'#68f1d3':'#edf7f9';c.strokeStyle='#071723';c.lineWidth=1.65;
    c.beginPath();c.roundRect(-9.5,-4.6,19,9.2,[2,4.6,4.6,2]);c.fill();c.stroke();
    c.shadowBlur=0;c.fillStyle=D.lines[l].color;c.fillRect(-8,-3.3,11.7,6.6);
    c.fillStyle='#0a2537';c.beginPath();c.moveTo(4.7,-2.8);c.lineTo(8.1,0);c.lineTo(4.7,2.8);c.closePath();c.fill();
    c.fillRect(-4,-3.2,1,6.4);c.restore();
  }
  const prefer=['MCAR','RICH','ANTC','DUBL','BERY','SFIA','DALY','EMBR','WOAK','BAYF','FRMT','CONC','DBRK','COLS','HAYW','24TH','ORIN','WCRK','SANL','GLEN','FTVL','MLPT','PITT','OAKL','NBRK','MONT','19TH','ASHB','ROCK','CAST','SSAN','LAKE','NCON','BALB','PLZA','DELN','CIVC','PCTR','PHIL','SBRN','12TH','POWL','16TH','WDUB','SHAY','WARM','MLBR','LAFY','COLM','UCTY'];
  const byCode=Object.fromEntries(D.stops.map((s,i)=>[s.id,i]));
  function draw(t,R,caps,station,sel,filter){
    resize();if(!W||!H)return;
    current={t,R,caps,station,sel};focus=station;
    if(line!==filter){line=filter;dirty=true}
    if(dirty)background();
    c.drawImage(bg,0,0,W,H);
    let m=Math.floor(t),vis=[];pts=[];
    for(let i=0;i<st.length;i++){
      const [x,y]=project(st[i]); if(x< -25||y< -25||x>W+25||y>H+25)continue;
      const q=R.q[i][m],r=Math.min(33,Math.sqrt(q)*.81);
      if(r>3)dot(c,x,y,r,'#ffac4938','#ffc36466');
      if(i===station)dot(c,x,y,13+Math.sin(t*2),'#39e9c13a','#72ffde',2);
      dot(c,x,y,i===station?5:Math.max(2.6,Math.min(4.5,scale/3.2)),i===station?'#5fffdc':'#f3fafc','#0b1b2b',1.6);
      pts.push({x,y,i,kind:0});vis.push(i)
    }
    let rail=[];
    for(let j=0;j<D.trips.length;j++){
      const v=D.trips[j];if(!caps[j]||line>=0&&v.l!==line&&j!==sel)continue;
      const pos=at(j,t);if(!pos)continue;
      if(pos.x< -20||pos.y< -20||pos.x>W+20||pos.y>H+20)continue;
      let o={...pos,i:j,kind:1,l:v.l};rail.push(o);pts.push(o)
    }
    rail.sort((a,b)=>(a.i===sel)-(b.i===sel));for(let o of rail)train(o,o.i===sel);
    const avoid=[[0,0,W<560?260:370,62],[W-62,0,W,166],[0,H-57,Math.min(W,486),H],...pts.map(p=>[p.x-7,p.y-6,p.x+7,p.y+6])];
    let show=[station,...prefer.map(code=>byCode[code]).filter(i=>i!==station)];
    c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
    for(let i of show){
      if(!vis.includes(i)||i!==station&&scale<8&&prefer.indexOf(D.stops[i].id)>17)continue;
      const [x,y]=project(st[i]);let tag=i===station;
      let text=short(i);
      c.font=(tag?'700 13px':scale>15?'700 12px':'700 11px')+' "DM Sans"';
      let w=c.measureText(text).width+(tag?20:4),h=tag?25:16;
      let spots=[[14,0],[-14-w,0],[12, -14],[-12-w,-14],[12,15],[-12-w,15],[-w/2, -23],[-w/2,22]];
      if(st[i][0]<-8||['DBRK','RICH','WOAK','DELN','MCAR'].includes(D.stops[i].id))spots=spots.map(p=>[-p[0]-w,p[1]]);
      for(let [dx,dy] of spots){
        let a=x+dx,top=y+dy-h/2,z=a+w,bt=top+h;
        if(a<4||z>W-4||top<2||bt>H-2)continue;
        if(avoid.some((r,k)=>a<r[2]+2&&r[0]<z+2&&top<r[3]+1&&r[1]<bt+1&&(!tag||k<3)))continue;
        if(tag){c.fillStyle='#66f0d1';c.beginPath();c.roundRect(a,top,w,h,6);c.fill();c.fillStyle='#072f34';c.fillText(text,a+10,top+h/2+.5)}
        else {c.strokeStyle='#102936';c.lineWidth=3.5;c.strokeText(text,a+2,top+h/2);c.fillStyle='#e2edf3';c.fillText(text,a+2,top+h/2)}
        avoid.push([a,top,z,bt]);break;
      }
    }
    if(W>640){
      c.fillStyle='#c1d5dc';c.font='11px "DM Sans"';c.textAlign='right';
      c.fillText('Station queue',W-21,H-30);dot(c,W-106,H-30,7,'#fbb45c5a','#f6c575c2');
      dot(c,W-106,H-30,2.2,'#f7faf9');
    }
    if(hover) tooltip(hover);
  }
  function match(x,y){let dist=15,result;for(let p of pts){let d=Math.hypot(p.x-x,p.y-y);if(d<dist){dist=d;result=p}}return result}
  function tooltip([x,y]){
    let o=match(x,y);tip.hidden=!o;cv.style.cursor=o?'pointer':'grab';if(!o)return;
    let {R,caps,t}=current,j=o.i,v=D.trips[j];
    tip.innerHTML=o.kind?'<b>'+D.lines[v.l].name+' · '+v.id+'</b><br>To '+short(v.s.at(-1))+' · '+num(onboard(R,j,t,o.k))+' on board':'<b>'+short(j)+'</b><br>'+num(R.q[j][Math.floor(t)])+' waiting';
    tip.style.left=Math.max(4,Math.min(W-tip.offsetWidth-5,x+14))+'px';tip.style.top=Math.max(5,y-tip.offsetHeight-14)+'px';
  }
  function zoom(f,x=W/2,y=H/2){let old=scale;scale=Math.min(320,Math.max(2.2,old*f));cx+=(x-W/2)*(1/old-1/scale);cy+=(y-H/2)*(1/old-1/scale);home=null;dirty=true}
  cv.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.23),e.offsetX,e.offsetY)};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);last=[e.offsetX,e.offsetY,cx,cy];tip.hidden=true;hover=null};
  cv.onpointermove=e=>{if(last){cx=last[2]-(e.offsetX-last[0])/scale;cy=last[3]-(e.offsetY-last[1])/scale;home=null;dirty=true}else{hover=[e.offsetX,e.offsetY];tooltip(hover)}};
  cv.onpointerleave=cv.onpointercancel=()=>{last=hover=null;tip.hidden=true};
  cv.onpointerup=e=>{
    if(last&&Math.hypot(last[0]-e.offsetX,last[1]-e.offsetY)<5){
      let o=match(e.offsetX,e.offsetY);if(o){if(o.kind)pickTrain(o.i);else pickStation(o.i)}
    }
    last=hover=null;tip.hidden=true;
  };
  return {draw,preset,zoom,invalidate(){dirty=true},locate(i,train,t){
    let p=train>=0?at(train,t):null;
    if(p){cx+=(p.x-W/2)/scale;cy+=(p.y-H/2)/scale}else [cx,cy]=st[i];
    scale=Math.max(scale,26);home=null;dirty=true;
  }};
}
