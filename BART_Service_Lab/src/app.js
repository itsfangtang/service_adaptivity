const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)];
const icons={play:'M7 4L20 12L7 20Z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',settings:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h9m4 0h5M7 4h4v4H7zM12 10h4v4h-4zM13 16h4v4h-4z',
map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15M15 6v15',chart:'M4 3v17h17M9 15V9m5 6V5m5 10v-3',export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.4',
fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',focus:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M12 2v4m0 12v4M2 12h4m12 0h4M11 12h2',back:'M15 5l-7 7 7 7',forward:'M9 5l7 7-7 7',next:'M5 5l10 7-10 7zM19 5v14',prev:'M19 5L9 12l10 7zM5 5v14',train:'M5 7q0-4 4-4h6q4 0 4 4v8q0 3-3 3H8q-3 0-3-3zM5 11h14M9 18l-3 3m9-3 3 3M9 15h.2m5.6 0h.2M12 3v8',people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20a7 6 0 0 1 14 0M17 5a4 4 0 0 1 0 7m1 3q3 1 3 5',diagram:'M3 3v18h18M7 4l10 14M10 18L20 4M14 4l7 10',check:'M4 13l5 5L20 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 3',arrow:'M3 12h18m-7-7 7 7-7 7'};
const icon=(v,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(v)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[v]+'"/></svg>';
all('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const pad=v=>String(v).padStart(2,'0'),clock=t=>pad(Math.floor(t/60)%24)+':'+pad(Math.floor(t)%60)+(t>=1440?'+':''),
num=v=>Math.round(v).toLocaleString('en-US'),displayDate=d=>d.startsWith('Day')?d:new Date(d+'T12:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'}),
short=i=>({SFIA:'SFO Airport',MLBR:'Millbrae',BERY:'Berryessa',PITT:'Pittsburg / Bay Point',OAKL:'Oakland Airport','12TH':'12th St · Oakland','19TH':'19th St · Oakland',CIVC:'Civic Center',NCON:'North Concord',PHIL:'Pleasant Hill',WARM:'Warm Springs',MONT:'Montgomery St',POWL:'Powell St',DBRK:'Downtown Berkeley',SSAN:'South SF',DUBL:'Dublin / Pleasanton',PLZA:'El Cerrito Plaza',DELN:'Del Norte','24TH':'24th St Mission','16TH':'16th St Mission'}[D.stops[i].id]||D.stops[i].name),
dot=l=>'<i class="dot" style="background:'+D.lines[l].color+'"></i>',option=(v,x)=>'<option value="'+v+'">'+x+'</option>';
const simulate=createEngine(D), clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const dailyCalls=D.stops.map(()=>[]);
D.trips.forEach((t,j)=>t.s.forEach((s,k)=>{if(k<t.s.length-1)dailyCalls[s].push({j,k,t:t.d[k],l:t.l,to:t.s.at(-1)})}));
dailyCalls.forEach(a=>a.sort((x,y)=>x.t-y.t||x.j-y.j));
const mapView=makeNetwork($('network'),$('mapTip'),s=>pickStation(s),j=>pickTrain(j));
let scanning=false,scanClock=0;
let plan=defaultPlan(),days=calendar(D,plan),which=1,index=2,minute=504.2,station=D.stops.findIndex(s=>s.id==='MCAR'),selected=-1,filter=-1,view='map',tab='ops',playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let variants,R,supplyNow,records=[],pausedForDialog=false,stamp=null,changed=true,cache=new Map(),lastDraw=0,prevTick=-1,edit=false,rerun=false,customRows=[];
function onboard(r,j,t,k){return t<D.trips[j].d[k]?Math.max(0,r.load[j][k]-r.board[j][k]):r.load[j][k]}
function dayRuns(i){
  if(cache.has(i))return cache.get(i);
  const day=days[i];
  let a=supply(D,plan,day,false),b=day.revised?supply(D,plan,day,true):a;
  let same=b===a||b.caps.every((x,j)=>x===a.caps[j]);
  let r0=simulate(day.total,a.caps),r1=same?r0:simulate(day.total,b.caps);
  const pair=[{run:r0,s:a},{run:r1,s:b}];cache.set(i,pair);
  if(cache.size>4)cache.delete(cache.keys().next().value);
  records[i]=pair.map(x=>summarize(x.run,x.s));
  return pair;
}
function numToday(){
  let day=days[index],v=which&&day.revised;
  let n=plan.base+' cars',scope=plan.target<0?'':D.lines[plan.target].name+' ';
  if(v)n=plan.next+' cars · '+scope+({both:'both peaks',day:'all day',am:'AM peak',pm:'PM peak'})[plan.window];
  else if(which&&plan.rule!=='never')n+=' · before revision';
  $('planDesc').innerHTML='<b>'+num(day.total)+' entries</b> · '+n+'<br>'+num(supplyNow.omitted?supplyNow.omitted: R.summary.activeTrips)+(supplyNow.omitted?' canceled':' trips')+' · '+(R.summary.wait/day.total).toFixed(1)+' min mean wait for the day';
}
function updateDay(i){
  index=clamp(i,0,days.length-1);variants=dayRuns(index);R=variants[which].run;supplyNow=variants[which].s;
  if(selected>=0&&!supplyNow.caps[selected])selected=-1;
  $('daySelect').value=index;$('dayLabel').textContent='Day '+(index+1)+' of '+days.length;
  $('scan').disabled=days.length<2; $('prevDay').disabled=!index;$('nextDay').disabled=index===days.length-1;
  all('[data-day]').forEach(b=>b.classList.toggle('active',+b.dataset.day===index));
  all('[data-plan]').forEach(b=>b.classList.toggle('active',+b.dataset.plan===which));
  $('keyText').textContent=which?'Fixed plan':'Revised plan';
  numToday();changed=true;render();
}
function setupDays(){
  $('daySelect').innerHTML=days.map(({date},i)=>option(i,displayDate(date))).join('');
  const mx=Math.max(...days.map(d=>d.total)),long=days.length>14;
  $('dayStrip').classList.toggle('long',long);
  $('dayStrip').innerHTML=days.map((d,i)=>'<button class="'+(d.revised?'change':'')+'" data-day="'+i+'" aria-label="Day '+(i+1)+'" title="'+displayDate(d.date)+' · '+num(d.total)+' entries · '+(d.revised?'revision available':'original plan')+'"><i style="height:'+((long?95:54)*d.total/mx)+'%"></i>'+(long?'':i+1)+'</button>').join('');
  all('[data-day]').forEach(b=>b.onclick=()=>updateDay(+b.dataset.day));
}
function setScan(v){
  scanning=v;scanClock=0;$('scan').classList.toggle('active',v);$('scan').innerHTML=icon(v?'pause':'play',11)+(v?'Stop days':'Play days');
}
function setPlay(v){
  setScan(false);
  playing=v;stamp=null;$('togglePlay').innerHTML=icon(v?'pause':'play',19);$('togglePlay').ariaLabel=v?'Pause':'Play';
}
function seek(t,hold=true){minute=clamp(t,D.start,D.end);if(hold)setPlay(false);changed=true;render()}
function pickStation(i,locate=false){
  station=i;selected=-1;if(locate){changeView('map');mapView.locate(i,-1,minute)}
  changed=true;render()
}
function pickTrain(j,t){
  if(!supplyNow.caps[j])return;
  selected=j;const v=D.trips[j];$('diagramLine').value=v.l;
  if(filter!==-1&&v.l!==filter)setFilter(v.l);
  if(t!=null){minute=clamp(t,D.start,D.end);setPlay(false)}
  if(view==='platform'){changeView('map');mapView.locate(station,j,minute)}
  changed=true;render()
}
function setFilter(l){
  filter=l;
  if(l>=0){$('diagramLine').value=l;if(selected>=0&&D.trips[selected].l!==l)selected=-1}
  all('[data-line]').forEach(x=>x.classList.toggle('active',l===+x.dataset.line));
  changed=true
}
function changeView(name){
  view=name;
  $('network').hidden=name!=='map';$('lines').hidden=$('mapTools').hidden=name!=='map';
  $('platform').hidden=name!=='platform';$('diagram').hidden=$('modeTools').hidden=name!=='diagram';$('mapTip').hidden=true;
  if(name==='platform'&&selected>=0){
    let r=D.trips[selected],k=r.d.findIndex(d=>d>=minute);station=r.s[clamp(k<0?r.s.length-2:k,0,r.s.length-2)];selected=-1
  }
  all('[data-view]').forEach(x=>x.classList.toggle('active',name===x.dataset.view));changed=true;render()
}
function polishCanvas(el){
  const w=el.clientWidth,h=el.clientHeight,r=Math.min(2,devicePixelRatio||1);
  if(el.width!==Math.floor(w*r)||el.height!==Math.floor(h*r)){el.width=w*r;el.height=h*r}
  let c=el.getContext('2d');c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);return [c,w,h]
}
function series(el,a,b,t,light=false){
  let [c,w,h]=polishCanvas(el);if(!w)return;
  let bottom=h-17,top=7,hi=Math.max(1,...a,...b),x=m=>(m-D.start)/(D.end-D.start)*w,y=q=>bottom-q*(bottom-top)/hi;
  c.font='10px "DM Mono"';c.textAlign='center';c.textBaseline='bottom';
  for(let m=300;m<=1500;m+=w<470?240:120){
    let xx=clamp(x(m),16,w-16);
    c.fillStyle=light?'#617b8a':'#9cb2be';c.fillText(pad(m/60%24)+(m>=1440?'+':':00'),xx,h);
    c.fillStyle=light?'#dbe7eb':'#ffffff15';c.fillRect(x(m),top,1,bottom-top)
  }
  function path(v){c.beginPath();for(let m=D.start;m<=D.end;m++)c.lineTo(x(m),y(v[m]))}
  path(a);c.lineTo(w,bottom);c.lineTo(0,bottom);c.closePath();let gr=c.createLinearGradient(0,0,0,bottom);
  gr.addColorStop(0,light?'#0bb59c61':'#50e6be7a');gr.addColorStop(1,light?'#0bb59c08':'#50e6be12');c.fillStyle=gr;c.fill();
  c.strokeStyle=light?'#9eb6bf':'#91a6be';c.lineWidth=1.2;c.setLineDash([3,3]);path(b);c.stroke();c.setLineDash([]);
  c.strokeStyle=light?'#007c70':'#52e4bf';c.lineWidth=1.65;path(a);c.stroke();
  const x0=x(t),y0=y(a[Math.floor(t)]);c.fillStyle=light?'#0d4050':'#edfdfb';c.fillRect(x0-1,0,1.5,bottom+2);
  c.beginPath();c.arc(x0,y0,3.75,0,Math.PI*2);c.fill();c.lineWidth=1.4;c.stroke()
}
function duo(a,v,b,w){return '<div class="duo"><div><label>'+a+'</label><b class="a">'+v+'</b></div><div><label>'+b+'</label><b>'+w+'</b></div></div>'}
function inspect(m){
  let tr=selected>=0?D.trips[selected]:null;
  $('objectTag').textContent=tr?'Train '+tr.id:'Station · '+D.stops[station].id;
  $('objectSelect').hidden=!!tr;
  $('station').value=station;
  let html='';
  if(!tr){
    const calls=dailyCalls[station].filter(v=>supplyNow.caps[v.j]), ls=[...new Set(calls.map(x=>x.l))].sort();
    const q=R.q[station],peak=Math.max(...q),k=q.indexOf(peak),n=calls.filter(x=>x.t>=m).slice(0,5);
    html='<div class="lineBadges">'+ls.map(l=>'<span>'+dot(l)+D.lines[l].name+'</span>').join('')+'</div>'+
      duo('Waiting now',num(q[m]),'Boarded today',num(calls.reduce((a,v)=>a+(v.t<=m?R.board[v.j][v.k]:0),0)))+
      '<div class="labelrow"><b>Station queue</b><span>Peak '+num(peak)+' at '+clock(k)+'</span></div><canvas id="mini" class="mini" aria-label="Daily station queue"></canvas>'+
      '<div class="between listhead"><h3>Departures</h3><span class="labelrow">Load at departure</span></div>'+
      n.map(v=>'<button class="depart '+(R.load[v.j][v.k]>=supplyNow.caps[v.j]-.01?'hot':'')+'" data-trip="'+v.j+'" data-t="'+v.t+'" title="Inspect train '+D.trips[v.j].id+'">'+dot(v.l)+'<time>'+clock(v.t)+'</time><b>'+short(v.to)+'</b><span>'+num(100*R.load[v.j][v.k]/supplyNow.caps[v.j])+'%</span></button>').join('')+
      (!n.length?'<p>No further departures today.</p>':'')+'<button class="link" id="platformBtn" data-go="platform">'+icon(view==='platform'?'map':'train',15)+(view==='platform'?'View on map':'Watch platform')+'</button>';
  }else{
    let j=selected,k=0;while(k<tr.a.length-1&&m>=tr.a[k+1])k++;
    const before=m<tr.a[0],after=m>=tr.a.at(-1),dwell=m<tr.d[k],load=before||after?0:onboard(R,j,m,k);
    const cap=supplyNow.caps[j],start=before?0:Math.min(k+(dwell?0:1),tr.s.length-1);
    html='<h2>'+dot(tr.l)+' '+D.lines[tr.l].name+' to '+short(tr.s.at(-1))+'</h2><p>'+(before?'Starts at '+clock(tr.d[0]):after?'Trip complete':dwell?'At '+short(tr.s[k]):short(tr.s[k])+' → '+short(tr.s[k+1]))+'</p>'+
    duo('On board',num(load),'Usable places',num(cap))+'<div class="track"><i style="width:'+100*load/cap+'%;background:'+D.lines[tr.l].color+'"></i></div><div class="subline">'+num(100*load/cap)+'% occupied · '+(tr.l===5?'Airport connector':supplyNow.cars[j]+' cars')+'</div>'+
    '<div class="between listhead"><h3>Stop arrivals</h3><span class="labelrow">Board / alight</span></div>'+
    tr.s.slice(start,start+7).map((u,i)=>'<button class="depart" data-stop="'+u+'" data-t="'+tr.a[start+i]+'"><time>'+clock(tr.a[start+i])+'</time><b>'+short(u)+'</b><span>+'+num(R.board[j][start+i])+' / −'+num(R.alight[j][start+i])+'</span></button>').join('')+
    '<button class="link" data-stop="'+tr.s[k]+'">'+icon('back',14)+' Station view</button>';
  }
  if(holdingInspector)return;
  $('objectInfo').innerHTML=html;
  if(!tr){
    series($('mini'),R.q[station],variants[1-which].run.q[station],minute,true);
    $('mini').onclick=e=>seek(Math.round(D.start+(D.end-D.start)*e.offsetX/e.target.clientWidth));
    $('platformBtn').onclick=()=>changeView(view==='platform'?'map':'platform');
  }
}
let holdingInspector=false;
$('objectInfo').addEventListener('pointerdown',()=>holdingInspector=true);
for(const ev of ['pointerup','pointercancel'])addEventListener(ev,()=>{if(holdingInspector)setTimeout(()=>{holdingInspector=false;changed=true},0)});
$('objectInfo').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const a=b.dataset;
  if(a.trip!==undefined){pickTrain(+a.trip,+a.t);if(view==='map')mapView.locate(station,selected,minute)}
  if(a.stop!==undefined){if(a.t)seek(+a.t);pickStation(+a.stop,true)}
});
function render(){
  if(tab!=='ops'||!R)return;
  const m=Math.floor(minute);
  if(changed||m!==prevTick){
    let t=R.totals,active=0;D.trips.forEach((v,j)=>{if(supplyNow.caps[j]&&v.a[0]<=m&&v.a.at(-1)>m)active++});
    const values=[active,t.waiting[m],t.riding[m],t.arrived[m],t.entered[m]];
    values.forEach((v,i)=>$('m'+i).textContent=num(v));
    $('time').textContent=clock(m);$('scrub').value=m;
    series($('trace'),t.waiting,variants[1-which].run.totals.waiting,minute);inspect(m);changed=false;prevTick=m;
  }
  if(view==='map')mapView.draw(minute,R,supplyNow.caps,station,selected,filter);
  else if(view==='diagram')drawMarey($('diagram'),D,R,supplyNow.caps,minute,+$('diagramLine').value,selected,pickTrain);
  else drawPlatform($('platform'),D,R,supplyNow.caps,minute,station,pickTrain)
}
function tick(ts){
  let elapsed=stamp==null?0:Math.min(100,ts-stamp);stamp=ts;
  if(tab==='ops'&&!$('modal').open&&!rerun){
    if(scanning){
      scanClock+=elapsed;
      if(scanClock>=2100){scanClock=0;if(index+1<days.length)updateDay(index+1);else setScan(false)}
    }
    if(playing){
      minute+=elapsed*(+$('speed').value)/1000;
      if(minute>D.end){
        if(index+1<days.length){minute=D.start+(minute-D.end);selected=-1;updateDay(index+1)}
        else {minute=D.end;setPlay(false)}
      }
    }
    if(ts-lastDraw>=(playing?29:64)){lastDraw=ts;render()}
  }
  requestAnimationFrame(tick)
}
function toggle(){
  if(scanning){setScan(false);return}
  if(!playing&&minute>=D.end&&index===days.length-1){minute=D.start;updateDay(0)}
  setPlay(!playing)
}
function showTab(key){
  tab=key;window.scrollTo(0,0);
  for(let k of ['ops','plans','results'])$(k).hidden=k!==key;
  all('nav [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===key));
  if(key==='ops'){changed=true;render();window.scrollTo(0,0)}
  if(key==='results')makeResults();
  if(key==='plans'&&!edit)fillEditor(plan);
  if(key!=='ops'){setPlay(false);$(key).scrollTop=0}
}
function progress(text,v){$('busy').hidden=!text;$('progress').textContent=text;$('busy').querySelector('progress').value=v}
async function completeRuns(){
  if(rerun)return false;
  rerun=true;
  try{
    for(let i=0;i<days.length;i++){
      if(records[i])continue;
      if(i%3===0||i===0){progress('Simulating day '+(i+1)+' of '+days.length,100*i/days.length);await new Promise(r=>setTimeout(r,12))}
      dayRuns(i)
    }
    return true
  }finally{rerun=false;progress('',100)}
}
function fillEditor(p){
  customRows=p.custom.slice();
  for(let k of Object.keys(p)){
    let el=$(k==='next'?'nextCars':k);
    if(!el)continue;
    if(k==='restore')el.checked=p[k];else el.value=p[k];
  }
  edit=true;visibility();
}
function readEditor(){
  const p=defaultPlan();
  for(let k of Object.keys(p)){
    let el=$(k==='next'?'nextCars':k);
    if(!el||el.parentElement.closest('label[hidden],div[hidden]')!==null)continue;
    if(el.type==='number'&&(!el.value||!el.validity.valid))throw Error('Check '+el.parentElement.textContent.trim()+' and enter a valid value.');
    p[k]=k==='restore'?el.checked:typeof p[k]==='number'?Number(el.value):el.value;
  }
  p.custom=p.source==='custom'?customRows.slice():[];
  if(p.source==='custom'&&!p.custom.length)throw Error('Choose a daily totals CSV first.');
  if(p.source==='custom')p.count=p.custom.length;
  if(p.source==='recorded'&&p.count+p.first>D.days.length)throw Error('Only '+(D.days.length-p.first)+' service days remain from this date. Choose an earlier date or a shorter window.');
  if(p.impact!=='none'&&(p.shockStart>p.shockEnd||p.shockEnd>p.count))throw Error('Keep disruption dates in order and inside the selected run.');
  if(p.rule==='date'&&p.reopen>p.count)throw Error('Choose a revision within the replay, or select No revision.');
  return p;
}
function visibility(){
  const src=$('source').value,rule=$('rule').value,impact=$('impact').value!=='none';
  $('firstWrap').hidden=src!=='recorded';$('fileWrap').hidden=src!=='custom';$('nWrap').hidden=src==='custom';$('lossWrap').hidden=src!=='recovery';
  $('shockWrap').hidden=!impact;$('reopenWrap').hidden=rule!=='date';$('thresholdWrap').hidden=rule!=='trigger';$('nextWrap').hidden=rule==='never';$('restoreWrap').hidden=!impact||rule==='never';
  $('fileState').textContent=customRows.length?customRows.length+' daily totals loaded.':'Use 1–123 unique, ascending dates. Files stay on your device.';
  $('demandNote').textContent=src==='recovery'?'Synthetic daily totals rise toward the 123-weekday mean. The remaining gap decays with a 10.5-day time constant.':'Each total scales the same average BART hourly OD pattern. '+(src==='recorded'?'Dates follow the 123 available weekdays, skipping gaps.':'Use YYYY-MM-DD dates with positive integer totals.');
  $('revisionNote').textContent=rule==='date'?'The change takes effect before service on this day and holds through the last day. Other trains keep their original size.':rule==='trigger'?'Check the previous day’s scaled entries after close. The first qualifying day triggers a change the following morning.':'Both plans will use the committed service throughout.';
  $('warning').textContent='';
  try{
    const p=readEditor(),d=calendar(D,p),k=d.findIndex(x=>x.revised);
    $('estimate').textContent=num(d.reduce((a,x)=>a+x.total,0))+' entries over '+d.length+' days. '+ (k>=0?'The revised plan starts on day '+(k+1)+'.':'No plan change in this run.');
  }catch(e){$('estimate').textContent=e.message}
}
function initializeEditor(){
  $('first').innerHTML=D.days.map((x,i)=>option(i,displayDate(x[0]))).join('');
  $('count').innerHTML=Array.from({length:123},(_,i)=>option(i+1,(i+1)+(i===0?' day':' days'))).join('');
  $('base').innerHTML=$('nextCars').innerHTML=[2,3,4,5,6,7,8,9,10].map(x=>option(x,x+' cars')).join('');
  $('target').innerHTML=option(-1,'All five main lines')+D.lines.slice(0,5).map((x,i)=>option(i,x.name)).join('');
  $('plans').addEventListener('input',e=>{if(e.target.id!=='upload')visibility()});
  $('recovery').onclick=()=>fillEditor({...defaultPlan(),source:'recovery',count:30,rule:'trigger',threshold:140000});
  $('yellow').onclick=()=>fillEditor({...defaultPlan(),target:0,impact:'half',shockStart:1,shockEnd:3,window:'am',reopen:2});
  $('week').onclick=()=>fillEditor(defaultPlan());
  $('reset').onclick=()=>{$('upload').value='';fillEditor(defaultPlan())};
  $('source').onchange=()=>{
    if($('source').value==='recovery'){$('count').value=30;$('rule').value='trigger';$('threshold').value=140000}
    if($('source').value==='recorded'){$('count').value=7;$('rule').value='date';$('reopen').value=3}
    visibility()
  };
  $('count').onchange=()=>{if(+$('count').value===1)$('rule').value='never';visibility()};
  $('upload').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>100000)throw Error('File exceeds 100 KB.');
      const lines=(await file.text()).replace(/^\uFEFF/,'').trim().split(/\r?\n/);
      if(lines.shift().trim()!=='date,weekday_boardings'||!lines.length||lines.length>123)throw Error('Use the example header and 1 to 123 rows.');
      const out=[];
      for(let row of lines){
        const m=/^(\d{4}-\d\d-\d\d),([0-9]{1,7})$/.exec(row.trim());
        if(!m||!+m[2]||+m[2]>2000000||isNaN(Date.parse(m[1]))||new Date(m[1]).toISOString().slice(0,10)!==m[1]||out.length&&m[1]<=out.at(-1)[0])throw Error('Check the date order or total on row '+(out.length+2)+'.');
        out.push([m[1],+m[2]])
      }
      customRows=out;if(out.length===1)$('rule').value='never';else if(out.length<+$('reopen').value)$('reopen').value=2;visibility()
    }catch(err){customRows=[];visibility();$('warning').textContent=err.message}
  };
  $('runBottom').onclick=()=>$('run').click();
  $('run').onclick=async()=>{
    try{
      const input=readEditor();let list=calendar(D,input);if(list.some(d=>d.total<1))throw Error('Every scaled day must have at least one passenger.');
      plan=input;days=list;records=[];cache.clear();edit=false;which=1;selected=-1;index=0;
      let day=days.findIndex(d=>d.revised);
      if(day<0)day=0;
      minute=504;setupDays();updateDay(day);
      await completeRuns();showTab('results')
    }catch(err){$('warning').textContent=err.message}
  };
  $('template').onclick=()=>save('BART_Daily_Template.csv',csv([['date','weekday_boardings'],...D.days.slice(0,7)]));
}
const delta=(v,dec=1)=>Math.abs(v)<.5*10**(-dec)?(0).toFixed(dec):(v>0?'+':'')+v.toFixed(dec);
function measure(v,k){return k==='wait'?v.wait/60:v[k]}
let barGeometry=null;
function drawBars(hover=-1){
  if(tab!=='results'||!records[0])return;
  const [c,w,h]=polishCanvas($('multi')),key=$('measure').value;
  let vals=records.map(pair=>pair.map(v=>measure(v,key))),high=Math.max(1,...vals.flat())*1.08;
  let unit=10**Math.floor(Math.log10(high/4)),step=Math.ceil(high/(4*unit))*unit;
  let left=high>=10000?66:47,right=w-6,span=(right-left)/days.length,base=h-26;
  barGeometry={left,span};c.textBaseline='middle';c.font='11px "DM Mono"';c.textAlign='right';
  for(let i=0;i<=4;i++){
    let y=base-(base-7)*i/4;c.fillStyle='#e7eef1';c.fillRect(left,y,right-left,1);c.fillStyle='#526f81';
    c.fillText((i*step).toLocaleString('en-US',{maximumFractionDigits:2}),left-7,y)
  }
  let inc=Math.max(1,Math.ceil(32/span));c.textAlign='center';
  vals.forEach((pair,i)=>{
    let x=left+span*(i+.5),b=Math.min(40,.36*span);
    if(i===hover||i===index&&hover<0){c.fillStyle='#007f7011';c.fillRect(x-span/2,0,span,base)}
    pair.forEach((v,j)=>{let height=v/(4*step)*(base-7);c.fillStyle=j?'#008779':'#94aab7';c.fillRect(x+(j?1:-1)*Math.min(1,span*.05)+(j?0:-b),base-height,b,height)});
    if(i%inc===0){c.fillStyle='#496576';c.fillText('D'+(i+1),x,h-10)}
  });
  $('hoverDay').textContent=hover<0?'Select a day to replay it':displayDate(days[hover].date)+'  ·  '+vals[hover].map(v=>v.toLocaleString('en-US',{maximumFractionDigits:2})).join(' → ');
}
function replay(i){if(i<0||i>=days.length)return;index=i;selected=-1;minute=504;updateDay(i);showTab('ops');setPlay(false)}
async function makeResults(){
  if(!await completeRuns()||tab!=='results')return;
  const sum=(k,j)=>records.reduce((a,p)=>a+p[j][k],0),n=sum('entered',0);
  const card=(label,a,b,unit,dec=0)=>{
    const f=v=>(Math.abs(v)<.5*10**(-dec)?0:v).toLocaleString('en-US',{maximumFractionDigits:dec,minimumFractionDigits:dec});
    return '<div class="score"><h3>'+label+'</h3><b>'+f(b)+' '+unit+'</b><span>Fixed '+f(a)+' · <strong>'+(b-a>=.5*10**(-dec)?'+':'')+f(b-a)+'</strong></span></div>'
  };
  let rev=days.findIndex(d=>d.revised);
  $('summaryText').textContent=days.length+' service days · '+num(n)+' entries · '+(plan.source==='recorded'?'Scaled weekday replay':plan.source==='custom'?'Imported totals':'Modeled recovery')+' · '+(rev<0?'No revision':'Plan reopens on day '+(rev+1))+' · Cards show the revised plan and its difference from fixed.';
  $('scoreboard').innerHTML=card('Wait per entrant',sum('wait',0)/n,sum('wait',1)/n,'min',2)+card('Unfinished at close',sum('unserved',0),sum('unserved',1),'')+card('Mainline car-hours',sum('carHours',0),sum('carHours',1),'',1)+card('Train trips',sum('activeTrips',0),sum('activeTrips',1),'');
  $('dailyTable').innerHTML='<thead><tr>'+['Service day','Entries','Fixed wait (min)','Revised wait (min)','Change (min)','Fixed unfinished','Revised unfinished','Δ car-hours','Replay'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+records.map(([a,b],i)=>'<tr><td>'+(plan.source==='recovery'?'Day '+(i+1):'D'+(i+1)+' · '+displayDate(days[i].date))+'</td><td>'+num(a.entered)+'</td><td>'+a.mean.toFixed(2)+'</td><td>'+b.mean.toFixed(2)+'</td><td>'+delta(b.mean-a.mean,2)+'</td><td>'+num(a.unserved)+'</td><td>'+num(b.unserved)+'</td><td>'+delta(b.carHours-a.carHours)+'</td><td><button class="link" data-replay="'+i+'">Replay '+icon('arrow',13)+'</button></td></tr>').join('')+'</tbody>';
  $('ledgerNote').textContent='Wait includes transfers and time spent waiting through service close. Each day starts empty. A passenger may face more than one capacity refusal.';
  all('[data-replay]').forEach(b=>b.onclick=()=>replay(+b.dataset.replay));drawBars()
}
function save(name,txt,mime='text/csv'){
  const url=URL.createObjectURL(new Blob([txt],{type:mime+';charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function csv(rows){return rows.map(r=>r.map(x=>typeof x==='number'?(Number.isInteger(x)?x:+x.toFixed(6)):String(x).includes(',')?'"'+String(x).replaceAll('"','""')+'"':x).join(',')).join('\r\n')+'\r\n'}
async function saveDays(){
  if(!await completeRuns())return;
  const fields=Object.keys(records[0][0]);
  save('BART_Daily_Comparison.csv',csv([['service_day','date_or_scenario','plan','revision_in_force',...fields.map(k=>({wait:'passenger_minutes',mean:'wait_min_per_entrant',peakTime:'peak_service_minute'}[k]||k))],...records.flatMap((pair,i)=>pair.map((r,j)=>[i+1,days[i].date,j?'revised':'fixed',+(j&&days[i].revised),...fields.map(k=>r[k])]))]))
}
function saveOne(mode){
  const stem='BART_D'+(index+1)+'_'+(which?'Revised':'Fixed');
  const mins=Array.from({length:D.end-D.start+1},(_,i)=>i+D.start);
  if(mode==='stations')save(stem+'_Stations.csv',csv([['minute','time',...D.stops.map(s=>s.id)],...mins.map(m=>[m,clock(m),...R.q.map(q=>q[m])])]));
  if(mode==='network')save(stem+'_Network.csv',csv([['minute','time',...Object.keys(R.totals)],...mins.map(m=>[m,clock(m),...Object.values(R.totals).map(q=>q[m])])]));
  if(mode==='trains')save(stem+'_Train_Calls.csv',csv([['trip_id','line','destination','sequence','stop','arrival_min','departure_min','cancelled','cars','capacity','board','alight','departure_load','capacity_refusals'],...D.trips.flatMap((t,j)=>t.s.map((s,k)=>[t.id,D.lines[t.l].name,D.stops[t.s.at(-1)].id,k+1,D.stops[s].id,t.a[k],t.d[k],+!supplyNow.caps[j],t.l===5?'':supplyNow.cars[j],supplyNow.caps[j],R.board[j][k],R.alight[j][k],R.load[j][k],R.denied[j][k]]))]));
  if(mode==='settings')save('BART_Scenario.json',JSON.stringify({plan,days,index,which,minute,station:D.stops[station].id},null,2),'application/json')
}
function modal(content){
  pausedForDialog=playing;setPlay(false);$('modalBody').innerHTML=content;$('modal').showModal();$('modal').scrollTop=0
}
function exportsDialog(){
  const items=[['days','Daily comparison','Fixed and revised outcomes for every service day'],['network','Network by minute','Entries, arrivals, queues, riding, boardings and capacity refusals'],['stations','Station queues','One column for each of the 50 BART stations'],['trains','Train calls','Every scheduled call with boarding, alighting and departure loads'],['settings','Scenario settings · JSON','Model controls and the demand sequence']];
  modal('<div class="kicker">Export data</div><h2>Save simulation results</h2><p>Detailed files use day '+(index+1)+' and the '+(which?'revised':'fixed')+' plan. Times are minutes from midnight. Passenger flows retain fractional values.</p>'+items.map(([k,x,y])=>'<button class="saveItem" data-save="'+k+'">'+icon('export')+'<span>'+x+'<small>'+y+'</small></span></button>').join(''));
  all('[data-save]').forEach(b=>b.onclick=()=>{$('modal').close();b.dataset.save==='days'?saveDays():saveOne(b.dataset.save)})
}
function notes(){
  modal('<div class="kicker">BART · Service Lab</div><h2>Reading the simulation</h2>'+
  '<p>Choose <b>Play days</b> to hold the clock fixed as dates advance. Switch between the fixed and revised plans at the same time. Click a station or train for details. Space pauses playback. The arrow buttons jump 15 minutes. The fastest speed advances about one service day in seven seconds.</p>'+
  '<h3>Timetable and demand</h3><p>The January 2, 2024 BART weekday schedule (GTFS v68) repeats on all days. Its 1,005 trips include 360 Oakland Airport connector runs. The 50 stations are connected along GTFS shapes. Times marked + fall after midnight.</p>'+
  '<p>The source gives 123 weekday totals from October 1, 2024 through April 1, 2025. Each scales one mean hourly origin–destination table. Entries occur uniformly between 05:00 and midnight, excluding same-station trips. Station-level flows on a given date are reconstructed. Recovery and imported totals are separate options.</p>'+
  '<h3>Movement and waiting</h3><p>Riders choose the earliest scheduled arrival with a five-minute transfer penalty and at least one minute to change. They know cancellations in advance. Through riders keep their places. Available space is split proportionally across eligible destinations. Each missed boarding due to capacity counts as a refusal, including repeat attempts.</p>'+
  '<p>Mean wait divides total platform minutes, including transfers, by entries. At 01:51 the next morning, remaining journeys count as unfinished and the following day starts empty. Counts are modeled passenger volumes, rounded for display. Real station crowding and train loads have not been validated.</p>'+
  '<h3>Service decisions</h3><p>Train size and usable places per car are assumptions. The first departure time of each trip controls its eligibility, with start included and end excluded. Cancellations count trips separately by line, direction and half-day. A revision changes train size on eligible trips and may restore cancellations. The Oakland Airport connector stays fixed. Mainline car-hours run from first departure to final arrival. Fleet, crew, turnback, dwell feedback and implementation constraints are outside this exercise.</p>'+
  '<h3>Reading the views</h3><p>Station halos show total waiting across lines. Train positions are interpolated. The platform illustrates one call at a time. The time–space diagram uses equal station spacing and a two-hour window. A line filter changes the display only. The network totals always cover all six services.</p>'+
  '<h3>Sources</h3><p>BART schedule and ridership summaries from the supplied offline companion to Zhou and Tang, <a href="https://github.com/itsfangtang/service_adaptivity" target="_blank" rel="noopener">Adaptive Public Transit Service Planning</a>. This independent simulation uses its own capacity and transfer model. The paper’s complete raw-data reproduction requires a separate BART archive.</p>'+
  '<details><summary>Credits and licenses</summary><pre style="white-space:pre-wrap;font-size:11px" id="licenseText"></pre></details>');$('licenseText').textContent=licenseText
}
function boot(){
  $('metrics').innerHTML=[['train','Active trains'],['clock','Waiting'],['people','On board'],['check','Completed'],['arrow','Entries']].map(([ic,txt],i)=>'<div><label>'+icon(ic)+txt+'</label><b id="m'+i+'"></b></div>').join('');
  $('station').innerHTML=D.stops.map((s,i)=>[s.name,i]).sort((a,b)=>a[0].localeCompare(b[0])).map(([n,i])=>option(i,short(i))).join('');
  $('lines').innerHTML='<button class="active" data-line="-1">All lines</button>'+D.lines.map((x,i)=>'<button data-line="'+i+'">'+dot(i)+x.name+'</button>').join('');
  $('diagramLine').innerHTML=D.lines.map((x,i)=>option(i,x.name+(i===5?' connector':' line'))).join('');
  all('[data-line]').forEach(b=>b.onclick=()=>setFilter(+b.dataset.line));all('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
  all('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  all('[data-plan]').forEach(b=>b.onclick=()=>{which=+b.dataset.plan;updateDay(index)});
  $('prevDay').onclick=()=>updateDay(index-1);$('nextDay').onclick=()=>updateDay(index+1);$('daySelect').onchange=e=>updateDay(+e.target.value);
  $('station').onchange=e=>{let i=+e.target.value;pickStation(i,view==='map');if(view==='diagram'&&!dailyCalls[i].some(x=>x.l===+$('diagramLine').value))$('diagramLine').value=dailyCalls[i][0].l};
  $('diagramLine').onchange=()=>{selected=-1;changed=true};
  $('locate').onclick=()=>{changeView('map');mapView.locate(station,selected,minute)};
  $('zoomIn').onclick=()=>mapView.zoom(1.4);$('zoomOut').onclick=()=>mapView.zoom(1/1.4);$('fit').onclick=()=>mapView.preset('all');$('core').onclick=()=>mapView.preset('core');
  $('scan').onclick=()=>{
    if(scanning){setScan(false);return}
    setPlay(false);if(index===days.length-1)updateDay(0);setScan(true)
  };
  $('togglePlay').onclick=toggle;$('prev').onclick=()=>seek(Math.floor(minute)-15);$('next').onclick=()=>seek(Math.floor(minute)+15);
  $('scrub').oninput=e=>seek(+e.target.value);
  $('scrub').onpointermove=e=>{
    let w=e.target.clientWidth,m=Math.round(clamp(e.offsetX/w,0,1)*(D.end-D.start)+D.start);
    $('peek').hidden=false;$('peek').textContent=clock(m)+' · '+num(R.totals.waiting[m])+' waiting';$('peek').style.left=clamp(e.offsetX-55,0,w-$('peek').offsetWidth)+'px';
  };
  $('scrub').onpointerleave=()=>$('peek').hidden=true;
  document.addEventListener('keydown',e=>{
    if(tab!=='ops'||$('modal').open||['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return;
    if(e.code==='Space'){e.preventDefault();toggle()}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();seek(Math.floor(minute)+(e.code==='ArrowRight'?15:-15))}
  });
  $('measure').onchange=()=>drawBars();
  const barAt=e=>Math.floor((e.offsetX-barGeometry.left)/barGeometry.span);
  $('multi').onpointermove=e=>{if(barGeometry)drawBars(clamp(barAt(e),0,days.length-1))};
  $('multi').onpointerleave=()=>drawBars();$('multi').onclick=e=>replay(barAt(e));
  $('downloadDays').onclick=saveDays;$('export').onclick=exportsDialog;$('methods').onclick=notes;
  $('modal').onclose=()=>setPlay(pausedForDialog);
  addEventListener('resize',()=>{changed=true;if(tab==='results')drawBars()});
  initializeEditor();setupDays();setPlay(playing);updateDay(index);document.fonts.ready.then(()=>{mapView.invalidate();changed=true;render()});
  requestAnimationFrame(tick)
}
boot();
