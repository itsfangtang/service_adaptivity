/* Side elevation of one call. Times are GTFS minutes. Motion between clock ticks,
   door dwell at zero-minute stops and the distribution of figures are illustrative.
   All displayed counts come from the same loading arrays as the network view. */
var drawPlatform = (() => {
  const cache = new WeakMap();
  const clamp = v=>Math.max(0,Math.min(1,v)), ease=v=>clamp(v)**2*(3-2*clamp(v));
  const n=v=>Math.round(v).toLocaleString('en-US');
  const clock=t=>String(Math.floor(t/60)%24).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+(t>=1440?'⁺':'');
  const short = {SFIA:'SFO Airport', MLBR:'Millbrae',BERY:'Berryessa',PITT:'Pittsburg / Bay Point',
    OAKL:'Oakland Airport','12TH':'12th St · Oakland','19TH':'19th St · Oakland',CIVC:'Civic Center',NCON:'North Concord',
    PHIL:'Pleasant Hill', WARM:'Warm Springs',MONT:'Montgomery St',POWL:'Powell St',DBRK:'Downtown Berkeley'};
  function callsAt(D,caps,s) {
    const a=[];
    D.trips.forEach((r,j)=>{
      if (!caps[j]) return;
      const k=r.s.indexOf(s);
      if(k<0 || k===r.s.length-1) return;
      a.push({j,k,arr:r.a[k],dep:r.d[k],r});
    });
    // Only one train is in the foreground. For simultaneous departures, show
    // the first in timetable order. All services still contribute to the queue.
    a.sort((x,y)=>x.dep-y.dep||x.j-y.j);
    return a.filter((x,i)=>!i||a[i-1].dep!==x.dep);
  }
  return function drawPlatform(canvas,D,run,caps,minute,station,onPick){
    const {width:W,height:H}=canvas.getBoundingClientRect();
    if(!run||W<60||H<90) return;
    let state=cache.get(canvas);
    if(!state || state.s!==station || state.run!==run || state.caps!==caps){
      state={s:station,run,caps,calls:callsAt(D,caps,station)};
      cache.set(canvas,state);
    }
    const calls=state.calls, m=Math.max(D.start,Math.min(D.end,minute));
    const next=calls.findIndex(v=>v.dep>=m), prev=(next<0?calls.length:next)-1;
    const after=i=> Math.min(1.0, (calls[i+1]?calls[i+1].dep-calls[i].dep:3)*.38);
    const i=prev>=0 && m<calls[prev].dep+after(prev)?prev:next;
    const e=calls[i], r=e&&e.r, t=e?e.dep:0, j=e?e.j:0, k=e?e.k:0;
    const a=e?Math.max(t-1.5,Math.min(e.arr,t-.36)):0;
    const left=i>0?calls[i-1].dep+after(i-1):a-2;
    const begin=Math.max(left,a-1.65), stop=Math.max(a,begin+.15);
    const inbound=clamp((stop-m)/(stop-begin)), outbound=e?clamp((m-t)/after(i)):1;
    const doors=e?ease((m-stop)/.12)*(1-ease((m-t)/.10)):0;
    const line=r?D.lines[r.l]:null, dest=r?D.stops[r.s.at(-1)]:null, st=D.stops[station];
    const q=run.q[station][Math.floor(m)], board=e?run.board[j][k]:0, off=e?run.alight[j][k]:0;
    const load=e?run.load[j][k]:0, leftAtDoor=e?run.denied[j][k]:0;
    const col=line?line.color:'#8ea5b8', ink='#0b1c2a', paper='#f2fbff', teal='#58e3cd', pale='#a0bace', amber='#ffc977';
    const dpr=Math.min(3,window.devicePixelRatio||1);
    if(canvas.width!==Math.round(W*dpr)) canvas.width=Math.round(W*dpr);
    if(canvas.height!==Math.round(H*dpr)) canvas.height=Math.round(H*dpr);
    const c=canvas.getContext('2d');
    c.setTransform(dpr,0,0,dpr,0,0);
    const grad=(y,h,...colors)=>{const g=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g};
    function box(x,y,w,h,color,rad=0){
      c.fillStyle=color;
      if(!rad) c.fillRect(x,y,w,h);
      else {c.beginPath(); c.roundRect(x,y,w,h,rad); c.fill()}
    }
    function dot(x,y,rx,ry,color){
      c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,Math.PI*2); c.fill();
    }
    function rule(x,y,xx,yy,color,w=1){
      c.beginPath(); c.lineWidth=w;c.strokeStyle=color;c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
    }
    function poly(v,color){
      c.beginPath(); c.moveTo(v[0],v[1]); for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fillStyle=color;c.fill()
    }
    function label(s,x,y,size,color,max=W,align='left',mono=false,bold=true){
      c.fillStyle=color; c.font=(!mono&&bold?'700 ':'400 ')+size+'px '+(mono?'"DM Mono",monospace':'"DM Sans",Arial,sans-serif');
      c.textAlign=align;c.textBaseline='middle'; c.fillText(s,x,y,Math.max(1,max));
    }
    const small=W<580, floorY=H-Math.min(H*.31,small?115:97);
    const deck=floorY*.69, sh=floorY*.31, scale=Math.min(floorY*.40/150,W/380);
    const roof=deck-146*scale;
    const signTop=floorY*.105,signH=floorY*.154;
    // Vaulted roof, diffused fixtures, tiled far wall and two rows of columns.
    box(0,0,W,H,ink);
    box(0,0,W,deck,grad(0,deck,'#0b1926','#243f53','#4b697a','#293e4b'));
    const tile=Math.max(12,floorY*.047);
    for(let x=0;x<W;x+=tile) box(x,sh*.53,1,deck-sh*.53,'#08192c4a');
    for(let y=sh*.53;y<deck;y+=tile)box(0,y,W,1,'#0e20354d');
    const span=Math.max(154,W/5.25);
    for(let x=-.5*span;x<W+span;x+=span){
      const p=x+span*.5;
      poly([p,deck,p,sh*.5,p+span*.12,sh*.46,p+span*.12,deck],'#112638');
      box(p,sh*.5,span*.075,deck-sh*.5,'#385469');
      box(p+1,sh*.5,2,deck-sh*.5,'#6c8999');
      box(p-5,sh*.5,span*.12+10,sh*.1,'#102336');
      box(p,deck-26,span*.12,26,'#172d3a');
      for(let l=0;l<3;l++) box(p,sh*.93+l*5,span*.075,2,'#72b8cc');
      box(p+span*.26,deck*.8,span*.54,6,'#7893a0',2);
      box(p+span*.27,deck*.72,span*.52,deck*.065,'#4f7083',2);
      for(let f of [.31,.72])box(p+span*f,deck*.8,5,deck*.15,'#173148');
    }
    box(0,0,W,sh*.47,'#0a1824');
    for(let y=4;y<sh*.44;y+=7)box(0,y,W,2,'#193144');
    for(let x=-span;x<W+span;x+=span){
      poly([x,0,x+span*.18,0,x+span*.02,sh*.5,x-14,sh*.5],'#1f3d52');
      c.shadowColor='#9ddfff'; c.shadowBlur=15;box(x+span*.15,sh*.19,span*.64,4,'#ecfcff',2); c.shadowBlur=0;
    }
    box(0,sh*.42,W,sh*.10,'#122737');
    box(0,sh*.5,W,2,'#5f8193');
    box(0,deck-sh*.1,W,sh*.1,'#0d202d');
    // Schematic illuminated strip map on the opposite platform.
    const panelW=Math.min(W*.77,760), panelX=(W-panelW)/2, panelY=deck*.49;
    box(panelX,panelY,panelW,deck*.246,'#10283be8',4);
    if(e){
      label('TO '+(short[dest.id]||dest.name).toUpperCase(),panelX+14,panelY+deck*.057,Math.min(12,deck*.05),paper,panelW*.58);
      label((r.s.length-k-1)+(r.s.length===k+2?' stop':' stops'),panelX+panelW-14,panelY+deck*.057,Math.min(12,deck*.05),pale,panelW*.3,'right',true);
      const yy=panelY+deck*.159;
      rule(panelX+16,yy,panelX+panelW-16,yy,col,3);
      for(let z=k;z<r.s.length;z++){
        const xx=panelX+16+(panelW-32)*(z-k)/(r.s.length-1-k);
        dot(xx,yy,z===k?6:3,z===k?6:3,z===k?teal:paper);dot(xx,yy,1.5,1.5,ink);
      }
    }else label('No further departures',W/2,panelY+deck*.12,Math.min(19,deck*.09),paper,panelW,'center');
    // Moving cars. Local dimensions are scaled to preserve the train silhouette.
    const present=e && inbound<1 && outbound<1;
    const carWidth=790, sign= r&&r.dir===0?-1:1;
    // Crop to an illustrative group of cars that spans the visible track.
    const carCount=Math.ceil(W*.94/(scale*carWidth));
    const travel=scale*carWidth*carCount+W*.065;
    const nose=X=>sign>0?X:W-X;
    const carStart=nose(W*.94-inbound*inbound*W*1.05+ease((outbound-.12)/.88)*travel);
    const doorCenters=[];
    function person(x,y,h,id,phase,speed,back,face){
      const top=['#4f94be','#d56e54','#6eb5af','#b2a5cf','#e5b654','#459794','#e7ebdf','#637baa','#7fb39c','#b56f83'];
      const skin=['#bd805b','#deaa83','#704739','#edbe95','#926148'][id*23%5];
      const coat=top[id*7%top.length], pants=['#203548','#151f33','#384458','#354f63'][id%4];
      const hair=['#291e26','#172431','#5e4232','#3e2e28','#a99072','#282633'][id%6];
      c.save();c.translate(x,y);c.scale(face*h/68,h/68);
      const sway=Math.sin(phase)*speed, bob=-Math.abs(sway)*1.5;
      c.lineCap='round';
      // Feet remain planted when idle. Alternating hips and shoulders when walking.
      for(let side of [-1,1]){
        const toe=side*(3+sway*8), lift=side*sway>0?Math.abs(sway)*4:0;
        rule(side*3,-29+bob,toe*.62+2*speed,-16-lift,pants,6);
        rule(toe*.62+2*speed,-16-lift,toe,-3-lift,pants,5);
        rule(toe-1,-2-lift,toe+3,-2-lift,id%3?'#0b1627':'#d9e3df',3.5);
      }
      c.translate(0,bob+Math.sin(phase*.34)*.42);
      box(-3,-55,6,7,skin);box(-8,-50,16,24,coat,5);
      for(let side of [-1,1]){
        const hand=side*(9-sway*7);rule(side*6,-46,side*10,-36,coat,5);
        rule(side*10,-36,hand,-27,coat,4);dot(hand,-26,2,2.6,skin);
      }
      dot(0,-59,6.15,7.5,skin);dot(-.3,-61,6.6,6,hair);
      if(back)box(-6.5,-62,12.5,id%4===1?15:8,hair,3);
      else {dot(5,-59,1.35,2,skin);dot(4,-59,.65,.65,ink)}
      if(id%6===1)dot(-6,-57,3.6,4.2,hair);
      if(id%7===2){box(-6.5,-66,13,5,coat,2);box(-7,-63,16,2,coat)}
      if(id%3!==1 && back){
        box(-6,-47,12,16,'#25394c',4);box(-5,-40,10,8,'#38556a',2);
        box(-2,-44,4,1.5,'#e0af6e');
      }else if(id%4===0)rule(6,-48,-6,-30,'#1c3248',1.9);
      c.restore();
    }
    if(present){
      c.save(); c.translate(carStart,roof); c.scale(sign*scale,scale);
      for(let a=0;a<carCount;a++){
        const l=-(a+1)*carWidth, right=l+carWidth-6;
        if(Math.max(carStart+sign*scale*l,carStart+sign*scale*right)<0||Math.min(carStart+sign*scale*l,carStart+sign*scale*right)>W)continue;
        if(a)box(right,22,11,98,'#253441');
        box(l+26,113,684,30,'#1a252e',3);
        for(let u of [l+73,right-110]){
          box(u-26,116,113,21,'#31414a',5);
          for(let dx of [0,60]) {dot(u+dx,134,13,13,'#080e14');dot(u+dx,134,8,8,'#465660');dot(u+dx,134,3,3,'#1e313a')}
        }
        for(let z=0;z<5;z++)box(l+170+z*81,116,75,18,z%2?'#324452':'#445865',3);
        box(l+22,0,carWidth-119,15,'#8ca8b8',6);
        for(let v=l+30;v<right-105;v+=5)box(v,3,2,6,'#5c7480');
        // Silver shell and pale blue roofline.
        const shell=grad(6,115,'#859ead','#f5fcfa','#c9d9dd','#f3f8f6','#a8bec8');
        box(l,7,carWidth-6-(a?0:35),112,shell,10);
        box(l+3,15,carWidth-13-(a?0:34),2,'#eaffff');
        box(l+2,27,carWidth-11-(a?0:35),59,'#1d3141',5);
        box(l+2,92,carWidth-11-(a?0:35),7,'#2585ae');
        box(l+2,101,carWidth-11-(a?0:35),3,'#4eb4cc');
        for(const offX of [9,153,227,399,473,646]){
          const wx=l+offX, ww=offX===646?68:offX===9?53:71;
          box(wx,32,ww,47,'#091d2c',5);
          box(wx+3,35,ww-6,40,grad(35,40,'#d3e9de','#91b7be','#456979'),3);
          box(wx+6,37,ww-12,2,'#eff9dc');
          box(wx+ww*.49,37,2,37,'#527288');
          for(let v=0;v<4;v++){
            const f=((v*31+offX*17+a*19)%100)/100;
            if(f>load/caps[j]*1.15)continue;
            const xx=wx+ww*(v+1)/5, yy=59+(v*17+offX)%10;
            dot(xx,yy,5,6,'#344858');box(xx-7,yy+5,14,75-yy-5,'#344858',4)
          }
          poly([wx+4,36,wx+ww*.64,36,wx+ww*.2,74,wx+4,74],'#ffffff23');
        }
        for(const dp of [108,349,598]){
          const dx=l+dp;
          const real=carStart+sign*scale*dx;
          if(real>10&&real<W-10)doorCenters.push(real);
          box(dx-36,22,72,95,'#263d4e',4);box(dx-30,25,60,89,grad(25,89,'#c3dbde','#4b6c79','#132939'));
          box(dx-24,28,48,3,'#ffffd2');box(dx-3,30,3,82,'#b7cdd4');
          for(let side of [-1,1]){
            const ox=dx+(side<0?-32:0)+side*doors*28;
            box(ox,23,31.5,91,'#94afb8',2);box(ox+1,25,29,87,'#d4e1e3',2);
            box(ox+4,31,23,50,'#172a3a',4);box(ox+6,33,19,46,grad(33,46,'#95c2cb','#396176'),3);
            box(ox+2,93,27,4,'#398ab2');
          }
          box(dx-29,114,58,3,'#ffd282');
          box(dx-6,17,12,3,doors>.55?'#30bc97':'#f6ab47',1);
        }
        if(!a){
          c.beginPath();c.moveTo(-68,7);c.bezierCurveTo(-20,7,-14,32,-4,76);
          c.quadraticCurveTo(3,116,-29,119);c.lineTo(-68,119);c.closePath();c.fillStyle=shell;c.fill();
          poly([-65,23,-29,23,-20,34,-10,72,-65,72],'#162b3c');
          poly([-61,29,-31,29,-18,65,-61,65],'#54849a');
          poly([-56,30,-32,30,-55,62],'#c5edf353');
          poly([-74,100,-34,84,-9,84,-12,104,-71,111],'#2583ad');
          c.shadowBlur=13;c.shadowColor='#fff5c3';dot(-13,88,4,6,'#fff6d3');c.shadowBlur=0;
          box(-61,78,21,5,col,2);
        }
        if(a===carCount-1) {
          box(l+2,32,4,50,'#3a505b',2);
          box(l+3,85,5,4,'#eb634d',1);
        }
      }
      c.restore();
    }
    // Concrete slabs, reflected light and tactile strip.
    box(0,deck,W,floorY-deck,grad(deck,floorY-deck,'#526e7f','#30485c','#24384b'));
    for(let x=-60;x<W+60;x+=64)rule(x,deck,x+(x-W/2)*.36,floorY,'#172e4080');
    for(let pos of [.18,.40,.68,.99])rule(0,deck+pos*sh,W,deck+pos*sh,'#172e4090');
    box(0,deck,W,2,'#d6e0d7');
    box(0,deck+3,W,sh*.067,'#e6ad47');
    for(let x=1;x<W;x+=5){box(x,deck+4,2,1.5,'#a37e36');box(x+2,deck+3+sh*.04,2,1.5,'#a37e36')}
    const fig=Math.max(17,Math.min(sh*.64,W*.154,96));
    const cols=Math.max(3,Math.floor((W-24)/(fig*.45))), per=3*cols;
    const unit=[1,2,5,10,20,25,50,100,200,500,1000,2000,5000].find(v=>q<=per*v)||Math.ceil(q/per);
    const count=Math.min(per,Math.round(q/unit));
    const crowd=[];
    // Relatively prime stride scatters groups without reusing a slot.
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    let stride=Math.ceil(cols*.6);
    while(gcd(stride,cols)!==1)stride++;
    for(let z=0;z<count;z++){
      const row=Math.floor(z/cols), u=z%cols;
      const slot= (u*stride+Math.floor(cols*.44)+row*3)%cols;
      const rank=slot+.37+((z*37)%13/13-.5)*.16+row*.135;
      let x=12+rank*(W-24)/cols, y=deck+sh*(.42+.235*row+.08*((z*7)%11/11));
      const entry=e&&doorCenters.length&&m>=stop&&m<t&&z>=count-Math.round(board/unit);
      const walk=entry?ease((m-stop)/(t-stop)):0;
      if(entry){
        const door=doorCenters.reduce((best,d)=>Math.abs(x-d)<Math.abs(x-best)?d:best);
        x+=(door-x)*walk;y+=((roof+115*scale)-y)*walk;
      }
      crowd.push({x,y,id:z,walk,opacity:1-ease((walk-.75)*4),h:fig*(.84+row*.09+(z*17%11)/100)*(1-.2*walk),back:true});
    }
    if(present&&doorCenters.length&&off>.5&&m>=stop&&m<t+.05){
      const amount=Math.min(doorCenters.length*2,Math.round(off/unit));
      for(let z=0;z<amount;z++){
        const walk=ease((m-stop)/(t-stop+.05)*1.55-(z%2)*.25);
        if(walk<=0||walk>=1)continue;
        const x=doorCenters[z%doorCenters.length]+walk*fig*(z%2?1:-1)*.5;
        const y=roof+115*scale+(floorY-roof-115*scale)*walk;
        crowd.push({x,y,walk,id:z+200,opacity:ease(walk*5)*ease((1-walk)*5),h:fig*(.65+.45*walk),back:false});
      }
    }
    crowd.sort((p,b)=>p.y-b.y);
    for(const p of crowd){
      c.globalAlpha=p.opacity;
      dot(p.x,p.y,p.h*.22,p.h*.043,'#091e2e75');
      person(p.x,p.y,p.h,p.id,p.id*17+(p.walk?p.walk*24:m*8),p.walk?1:0,p.back,p.id%2?1:-1);
    }
    c.globalAlpha=1;
    // Suspended physical signs, fixed above the car envelope.
    const margin=Math.min(30,W*.03), lx=margin, rx=W*(small?.445:.47), L=rx-lx-margin*.56, R=W-rx-margin;
    for(const [x,w] of [[lx,L],[rx,R]]){
      for(let z of [.08,.92])box(x+w*z-1,0,3,signTop,'#071520');
      box(x-1,signTop-1,w+2,signH+3,'#517283',5);
      box(x,signTop,w,signH,'#091a28',4);
    }
    const pad=small?8:15, hh=signTop+signH*.32, base=signTop+signH*.70;
    label('BART   /   '+st.id,lx+pad,hh,Math.max(9,Math.min(13,signH*.24)),teal,L-pad*2,'left',true);
    label(short[st.id]||st.name,lx+pad,base,Math.max(10,Math.min(25,signH*.4)),paper,L-pad*2);
    box(rx,signTop,5,signH,col,3);
    const status=!e?'End of service':m>t?'Departing':doors>.25?'Boarding':present&&m<e.arr?'Arriving':'Next departure';
    label((e?line.name+'  /  ':'')+status,rx+pad+3,hh,Math.max(9,Math.min(14,signH*.26)),col,R-2*pad-5);
    if(e){
      const wd=small?43:Math.min(82,R*.29);
      label('→ '+(short[dest.id]||dest.name),rx+pad+3,base,Math.max(11,Math.min(22,signH*.36)),paper,R-wd-2*pad-9);
      label(clock(t),W-margin-pad,base,Math.max(11,Math.min(20,signH*.35)),amber,wd,'right',true);
    }else if(calls.length) label('Last train  '+clock(calls.at(-1).dep),rx+pad+3,base,Math.max(10,Math.min(18,signH*.35)),paper,R-2*pad-5);
    // Screen readout separates all-station queue from call-specific figures.
    const band=H-floorY, mid=small?W*.32:W*.295, padX=Math.min(21,W*.025);
    box(0,floorY,W,band,ink);box(0,floorY,W,1,'#30495b');
    box(mid,floorY+band*.16,1,band*.69,'#385060');
    const fs= Math.min(12,Math.max(9,band*.14));
    label('WAITING · ALL LINES',padX,floorY+band*.23,fs,pale,mid-padX*2);
    label(n(q),padX,floorY+band*.52,Math.min(31,band*.32),teal,mid-padX*2,'left',true);
    label('1 figure ≈ '+n(unit)+(small?'':' rider'+(unit===1?'':'s')),padX,floorY+band*.81,fs,pale,mid-padX*2,'left',false,false);
    const start=mid+padX, width=W-start-padX;
    if(e){
      const call='Trip '+r.id+(small?'':'   ·   Departure '+clock(t));
      label(call,start,floorY+band*.23,fs+1,paper,width*.58);
      label('Inspect train  ↗',W-padX,floorY+band*.23,fs+1,teal,width*.39,'right');
      const fields=[[small?'Board':'Boarding',board],[small?'Exit':'Alighting',off],[small?'Denied':'Denied boarding',leftAtDoor],[small?'Load':'On departure',load]];
      const shares=[0,.215,.41,.71,1];
      fields.forEach(([name,val],z)=>{
        const x=start+width*shares[z],w=width*(shares[z+1]-shares[z])-5;
        label(name,x,floorY+band*.49,fs,pale,w,'left',false,false);
        label(n(val)+(z===3?'/'+n(caps[j]):''),x,floorY+band*.75,Math.min(small?14:20,band*.23),z===2&&val>.5?amber:paper,w,'left',true);
      });
    }else {
      label('STATION WAIT · FULL DAY',start,floorY+band*.27,fs,pale,width);
      label(n(run.waitByStation[station]/60)+' passenger-hours',start,floorY+band*.61,Math.min(20,band*.21),paper,width);
    }
    canvas.onclick=e&&onPick?()=>onPick(j,t):null;
    canvas.style.cursor=e?'pointer':'default';
  };
})();
