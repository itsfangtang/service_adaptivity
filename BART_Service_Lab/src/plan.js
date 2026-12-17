/* One committed timetable, with at most one reopening. Times are service minutes. */
function defaultPlan(){
  return {source:'recorded',first:0,count:7,scale:100,loss:58,base:6,next:8,space:56.25,target:-1,
          impact:'none',shockStart:1,shockEnd:3,rule:'date',reopen:3,threshold:175000,
          window:'both',restore:true,custom:[]};
}
function calendar(D,p){
  let rows;
  if(p.source==='custom') rows=p.custom;
  if(p.source==='recorded') rows=D.days.slice(p.first,p.first+p.count);
  if(p.source==='recovery'){
    const mean=D.days.reduce((a,b)=>a+b[1],0)/D.days.length;
    rows=Array.from({length:p.count},(_,i)=>['Day '+(i+1),Math.round(mean*(1-p.loss/100*Math.exp(-i/10.5)))]);
  }
  if(!rows||!rows.length) throw Error('Choose at least one service day.');
  let revised=false;
  return rows.map(([date,v],i)=>{
    const total=Math.round(v*p.scale/100);
    if(i>0 && (p.rule==='date' && i+1===p.reopen || p.rule==='trigger' && Math.round(rows[i-1][1]*p.scale/100)>=p.threshold)) revised=true;
    return {date,total,sourceTotal:v,revised,impact:p.impact!=='none'&&i+1>=p.shockStart&&i+1<=p.shockEnd};
  });
}
function supply(D,p,day,useRevision){
  let alt=useRevision&&day.revised;
  const count={}, caps=[],cars=[], byLine=D.lines.map(()=>({trips:0,cars:0,cancelled:0}));
  let carTrips=0,carHours=0,omitted=0, affected=0;
  D.trips.forEach((t,j)=>{
    const m=t.d[0], main=t.l!==5, key=t.l+':'+t.dir+':'+(m<720?0:1);
    const am=m>=360&&m<540, pm=m>=900&&m<1080;
    const inWindow=p.window==='day'||p.window==='both'&&(am||pm)||p.window==='am'&&am||p.window==='pm'&&pm;
    const applies=main&&(p.target===-1||t.l===p.target)&&inWindow;
    let lost=false;
    if(applies&&day.impact&&!(alt&&p.restore)){
      count[key]=(count[key]||0)+1;
      lost=p.impact==='half'?count[key]%2===0:p.impact==='third'&&count[key]%3===0;
    }
    const size=lost?0:main?(applies&&alt?p.next:p.base):0;
    caps[j]=main?size*p.space:100;
    cars[j]=size;
    if(lost){omitted++;byLine[t.l].cancelled++;}
    else {byLine[t.l].trips++;byLine[t.l].cars+=size;}
    if(applies)affected++;
    carTrips+=size;carHours+=size*(t.a.at(-1)-m)/60;
  });
  return {caps,cars,carTrips,carHours,omitted,affected,byLine};
}
function summarize(run,service) {
  const {carTrips,carHours,omitted}=service;
  return {...run.summary,carTrips,carHours,omitted,mean:run.summary.entered?run.summary.wait/run.summary.entered:0};
}
if(typeof module!=='undefined'&&module.exports)module.exports={defaultPlan,calendar,supply,summarize};
