#!/usr/bin/env node
// No packages needed. Run from the project folder with node validate.js.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const hash=require('node:crypto').createHash;
const createEngine=require('./src/engine.js');
const {defaultPlan,calendar,supply,summarize}=require('./src/plan.js');
const D=require('./src/data.json'), simulate=createEngine(D);
const out=path.join(__dirname,'outputs');
fs.mkdirSync(out,{recursive:true});
const save=(name,body)=>fs.writeFileSync(path.join(out,name),body);
const json=(name,obj)=>save(name,JSON.stringify(obj,null,2)+'\n');
const signature=file=>hash('sha256').update(fs.readFileSync(path.join(__dirname,'src',file))).digest('hex');
const checks={
  status:'RUNNING',sha256:Object.fromEntries(['data.json','engine.js','plan.js'].map(f=>[f,signature(f)])),
  unitChecks:[],scenarios:{},planDays:0,trainStops:0,stationMinutes:0,networkMinutes:0,
  maxAbsError:{network:0,train:0,stationSum:0,waitMinutes:0,stationWaitMinutes:0},
};
json('validation.json',checks);
process.once('uncaughtException',error=>{
  checks.status='FAIL';
  checks.error=error.message;
  json('validation.json',checks);
  console.error(error);
  process.exitCode=1;
});
function near(a,b,what,eps=1e-5,metric=''){
  const error=Math.abs(a-b);
  if(!(error<=eps)) throw Error(what+' mismatch, got '+a+', expected '+b);
  if(metric) checks.maxAbsError[metric]=Math.max(checks.maxAbsError[metric],error);
}
function tiny(legs,od=[[0,1,0,60]]){
  return createEngine({start:0,end:65,stops:[0,1,2],od,
    trips:legs.map(([s,a])=>({s,a,d:a}))});
}
function unitTests(){
  // 60 entries over 60 minutes. At minute 30, only 20 can board.
  const short=tiny([[[0,1],[30,31]],[[0,1],[60,61]]]);
  let r=short(60,[20,40]);
  near(r.summary.wait,1200,'capacity wait');
  near(r.summary.denied,10,'capacity refusals');
  near(r.q[0][30],10,'carried queue');
  near(r.summary.arrived,60,'arrival count');
  checks.unitChecks.push('capacity and backlog');
  r=short(60,[0,0]);
  near(r.summary.wait,2100,'wait at closure');
  near(r.summary.unserved,60,'unserved total');
  near(short(60,[20,40]).summary.wait,1200,'routing cache after cancelled service');
  checks.unitChecks.push('all cancelled and restored');
  r=short(0,[20,40]);
  near(r.summary.wait+r.summary.arrived+r.summary.unserved,0,'empty demand');
  checks.unitChecks.push('zero entries');
  r=tiny([[[0,1],[60,61]],[[1,2],[61,62]],[[1,2],[62,63]]],[[0,2,0,60]])(60,[60,60,60]);
  near(r.summary.wait,1860,'one-minute transfer');
  near(r.summary.transfers,60,'transfers'); near(r.board[1][0],0,'same-minute connection');
  near(r.board[2][0],60,'later connection');
  checks.unitChecks.push('one-minute minimum change');
  r=tiny([[[0,1,2],[60,61,64]],[[1,2],[62,63]]],[[0,2,0,60]])(60,[60,60]);
  near(r.summary.wait,1800,'direct wait'); near(r.summary.transfers,0,'prefer through train');
  checks.unitChecks.push('transfer penalty');
  r=tiny([[[0,1,2],[60,61,64]]],[[0,1,0,15],[0,2,0,45]])(60,[20]);
  near(r.alight[0][1],5,'first destination'); near(r.alight[0][2],15,'second destination');
  near(r.summary.unserved,40,'unserved after proportional allocation');
  checks.unitChecks.push('proportional allocation');
}
unitTests();
const cases={
  default_7_days:defaultPlan(),
  recovery_30_days:{...defaultPlan(),source:'recovery',count:30,rule:'trigger',threshold:140000},
  restore:{...defaultPlan(),count:4,impact:'half',target:0,shockStart:1,shockEnd:3,rule:'date',reopen:2,restore:true},
  retain:{...defaultPlan(),count:4,impact:'third',target:-1,shockStart:2,shockEnd:3,rule:'date',reopen:2,restore:false},
  locked:{...defaultPlan(),count:2,rule:'never'}
};
const sourceMass=new Float64Array(D.stops.length);
let totalMass=0;
for(const [u,v,h,x] of D.od){sourceMass[u]+=x;totalMass+=x;}
function auditDay(day,svc,r){
  const {summary:s,totals:g}=r;
  const boarded=new Float64Array(D.end+1),exited=new Float64Array(D.end+1);
  const queueSum=new Float64Array(D.end+1);
  let denied=0,peak=0,peakTime=D.start,maxLoad=0;
  for(let j=0;j<D.trips.length;j++){
    const trip=D.trips[j],cap=svc.caps[j];
    let mass=0;
    for(let k=0;k<trip.s.length;k++){
      checks.trainStops++;
      const b=r.board[j][k],a=r.alight[j][k],x=r.load[j][k],d=r.denied[j][k];
      if(!(b>=0 && a>=0 && d>=0 && x>=0 && x<=cap+1e-6 && a<=mass+1e-6))
        throw Error('Invalid flow at '+trip.id+' stop '+k);
      if(!cap && b+a+x+d!==0) throw Error('Cancelled trip carried flow');
      if(d>1e-6) near(x,cap,'refusals on a train below capacity');
      mass+=b-a;
      near(x,mass,'departure load',1e-6,'train');
      maxLoad=Math.max(maxLoad,x);
      denied+=d; boarded[trip.d[k]]+=b; exited[trip.a[k]]+=a;
    }
    near(mass,0,'terminal load');
  }
  for(let u=0;u<r.q.length;u++){
    let wait=day.total*sourceMass[u]/totalMass/2;
    for(let t=D.start;t<=D.end;t++){
      checks.stationMinutes++;
      const x=r.q[u][t];
      if(!(x>=0)) throw Error('Invalid station stock');
      queueSum[t]+=x;
      if(t<D.end) wait+=x;
    }
    // Display buffers store float32, while accounting uses double precision.
    near(wait,r.waitByStation[u],'station wait',Math.max(1e-4,wait*1e-7),'stationWaitMinutes');
  }
  let riding=0,wait=day.total/2,boards=0;
  near(g.waiting[D.start]+g.riding[D.start],0,'start empty');
  for(let t=D.start;t<=D.end;t++){
    checks.networkMinutes++;
    riding+=boarded[t]-exited[t]; boards+=boarded[t];
    near(riding,g.riding[t],'onboard stock');
    near(boards,g.boardings[t],'cumulative boardings');
    near(g.entered[t],g.arrived[t]+g.waiting[t]+g.riding[t],'network balance',1e-5,'network');
    near(queueSum[t],g.waiting[t],'sum of queues',Math.max(1e-5,g.waiting[t]*1e-7),'stationSum');
    if(g.waiting[t]>peak){peak=g.waiting[t];peakTime=t;}
    if(t<D.end) wait+=g.waiting[t];
  }
  near(wait,s.wait,'queue integral',1e-5,'waitMinutes');
  near(g.riding[D.end],0,'empty trains at close');
  near(s.arrived+s.unserved,day.total,'end stock');
  near(s.unserved,g.waiting[D.end],'unserved');
  near(s.boardings,boards,'boardings');near(s.transfers,boards-s.arrived,'transfers');
  near(denied,s.denied,'refusals');
  near(peak,s.peak,'peak');near(peakTime,s.peakTime,'peak minute');
  near(maxLoad,s.maxLoad,'max load');
  assert.equal(s.activeTrips+svc.omitted,D.trips.length);
  checks.planDays++;
}
const header='day,label,plan,revision_in_force,disruption_day,entries,arrived,unserved,boardings,transfer_alightings,capacity_refusals,passenger_wait_minutes,mean_wait_minutes_per_entrant,peak_waiting,peak_minute_after_midnight,max_train_load,active_trips,cancelled_trips,mainline_car_trips,mainline_car_hours';
const clean=x=>typeof x==='number' ? +x.toFixed(6):x;
for(const [name,p] of Object.entries(cases)){
  const days=calendar(D,p),rows=[header];
  const first=days.findIndex(x=>x.revised)+1;
  const reached=days.findIndex(d=>d.total>=p.threshold);
  const expected=p.rule==='trigger' && reached>=0 ? reached+2 : p.rule==='date'?p.reopen:0;
  assert.equal(first,expected>days.length ? 0 : expected);
  assert.equal(days.length,p.count);
  const record=checks.scenarios[name]={days:days.length,firstRevisedDay:first||null};
  const plans=['fixed','revised'];
  for(const plan of plans) record[plan]={entries:0,passengerWaitMinutes:0,unserved:0,mainlineCarHours:0,cancelledTrips:0};
  for(const [i,day] of days.entries()){
    assert.equal(day.revised,!!first && i+1>=first);
    const pair=plans.map((plan,z)=>{
      const svc=supply(D,p,day,z===1),r=simulate(day.total,svc.caps);
      auditDay(day,svc,r);
      const s=summarize(r,svc),use=!!z && day.revised, a=record[plan];
      const shouldCancel=day.impact && !(use && p.restore);
      assert.equal(s.omitted>0,shouldCancel);
      assert.equal(svc.byLine[5].cancelled,0);
      a.entries+=day.total; a.passengerWaitMinutes+=s.wait; a.unserved+=s.unserved;
      a.mainlineCarHours+=s.carHours; a.cancelledTrips+=s.omitted;
      rows.push([i+1,day.date,plan,+use,+day.impact,day.total,s.arrived,s.unserved,s.boardings,
        s.transfers,s.denied,s.wait,s.mean,s.peak,s.peakTime,s.maxLoad,s.activeTrips,s.omitted,
        s.carTrips,s.carHours].map(clean).join(','));
      return s;
    });
    if(!day.revised) assert.deepEqual(pair[0],pair[1]);
  }
  for(const plan of plans){
    const a=record[plan];a.waitMinutesPerEntrant=a.passengerWaitMinutes/a.entries;
    for(const key in a) a[key]=clean(a[key]);
  }
  if(name.endsWith('_days')) save(name+'.csv',rows.join('\n')+'\n');
}
json('scenarios.json',cases);
for(const k in checks.maxAbsError) checks.maxAbsError[k]=+checks.maxAbsError[k].toPrecision(4);
checks.status='PASS';
json('validation.json',checks);
console.log('PASS',checks.unitChecks.length,'unit cases,',checks.planDays,'network plan-days,',checks.trainStops,'train calls,',checks.networkMinutes,'network minutes.');
