/*
 * BART timetable loader. Adapted from the earliest-journey idea in
 * examples/gtfs_map/build_map.py (MIT, copyright 2026 fangtang).
 * See ENGINE.md for the time convention, allocation rule and checks.
 */
function createEngine(D) {
  const {trips, stops, start, end} = D;
  const N = stops.length, T = trips.length, L = end + 1, NN = N*N;
  const penalty = 5, INF = 1e9, BOARD = 1, ALIGHT = 2;
  const zero = n => new Float64Array(n);
  const buckets = n => Array.from({length:n}, () => []);
  const incoming = buckets(L), outgoing = buckets(L), from = buckets(N);
  const hops = [];
  // Each hop has one departure and one arrival. GTFS times here are integer
  // minutes since the beginning of the service date, including after midnight.
  for (let j=0; j<T; j++) {
    const {s, a, d} = trips[j];
    for (let k=0; k+1<s.length; k++) {
      const t=d[k], arrival=a[k+1];
      if (!Number.isInteger(t) || !Number.isInteger(arrival) || t < start ||
          arrival > end || arrival <= t || (k > 0 && a[k] > t))
        throw Error('Invalid timetable for trip ' + trips[j].id);
      const h={j, k, t, arrival, u:s[k], v:s[k+1], offset:N*hops.length};
      hops.push(h);
      outgoing[t].push(h);
      incoming[arrival].push(h);
      from[h.u].push(h);
    }
  }
  const none=hops.length*N;
  for (const a of from) {
    a.sort((x,y) => x.t-y.t || x.j-y.j);
    for (let i=0; i<a.length; i++)
      a[i].later = i+1<a.length ? a[i+1].offset : none;
  }
  for (const h of hops) {
    const a = from[h.v];
    let lo=0, hi=a.length;
    // Strict inequality prevents instant changes even at a shared platform.
    while (lo<hi) {
      const m=(lo+hi)>>1;
      if (a[m].t<=h.arrival) lo=m+1;
      else hi=m;
    }
    h.change = lo<a.length ? a[lo].offset : none;
  }

  // The number of usable places affects loading only. A cancelled train
  // changes the routing graph, so cache by the cancellation pattern.
  const routeCache = new Map();
  const best = new Int32Array(none+N), stay = new Int32Array(N*T);
  function routes(caps, key) {
    if (routeCache.has(key)) return routeCache.get(key);
    best.fill(INF);
    stay.fill(INF);
    const rule = new Uint8Array(none);
    for (let t=end; t>=start; t--) {
      const out=outgoing[t];
      for (let i=out.length-1; i>=0; i--) {
        const h=out[i], off=h.offset, k=N*h.j;
        if (!caps[h.j]) {
          for (let d=0; d<N; d++) best[off+d]=best[h.later+d];
          continue;
        }
        for (let d=0; d<N; d++) {
          const through=stay[k+d];
          const transfer=best[h.change+d]+penalty;
          const leave=h.v===d || transfer<through;
          const via=h.v===d ? h.arrival : (leave ? transfer : through);
          const alt=best[h.later+d];
          stay[k+d]=via;
          const take=h.u!==d && via<INF && via<=alt;
          best[off+d]=take ? via : alt;
          rule[off+d]=(take ? BOARD : 0) | (leave ? ALIGHT : 0);
        }
      }
    }
    if (routeCache.size>=5) routeCache.delete(routeCache.keys().next().value);
    routeCache.set(key,rule);
    return rule;
  }

  // OD weights are normalized to exactly the requested service-day total.
  const hours = Math.floor(end/60)+1;
  const rate=zero(hours*NN), inflow=zero(hours*N);
  let base=0;
  for (const [u,v,h,x] of D.od) {
    if (!x) continue;
    if (x<0 || !Number.isFinite(x) || h*60<start || (h+1)*60>end ||
        u<0 || v<0 || u>=N || v>=N || u===v)
      throw Error('Invalid hourly OD input');
    rate[h*NN+u*N+v]+=x/60;
    inflow[h*N+u]+=x/60;
    base+=x;
  }
  if (!(base>0)) throw Error('Empty OD profile');

  return function simulate(total, caps) {
    if (!Number.isFinite(total) || total<0 || !caps || caps.length!==T)
      throw Error('Invalid daily demand or capacity vector');
    let key='', activeTrips=0;
    for (let j=0; j<T; j++) {
      if (!(caps[j]>=0)) throw Error('Invalid capacity for trip '+trips[j].id);
      if (caps[j]>0) activeTrips++;
      else key+=j+',';
    }
    const rule=routes(caps,key);
    const byStop=()=>trips.map(r=>zero(r.s.length));
    const load=byStop(), board=byStop(), alight=byStop(), denied=byStop();
    const q=Array.from({length:N}, ()=>new Float32Array(L));
    const waitByStation=zero(N), stock=zero(N), platform=zero(NN), on=zero(N*T);
    const totals={entered:zero(L),arrived:zero(L),waiting:zero(L),
                  riding:zero(L),boardings:zero(L),denied:zero(L)};
    const scale=total/base, pending=[];
    let entered=0, arrived=0, boardings=0, transfers=0, refusals=0;
    let riding=0, peak=0, peakTime=start, maxLoad=0, unserved=0;
    for (let t=start; t<=end; t++) {
      if (t>start) {
        // Integrate the previous minute exactly for uniform entry rates.
        const hour=Math.floor((t-1)/60), idx=hour*NN;
        for (let u=0; u<N; u++) {
          const x=inflow[hour*N+u]*scale;
          waitByStation[u]+=stock[u]+x/2;
          stock[u]+=x;
          entered+=x;
          if (x>0) {
            const lo=u*N, hi=lo+N;
            for (let i=lo; i<hi; i++) platform[i]+=rate[idx+i]*scale;
          }
        }
      }
      // Alight at arrival. Hold changes until all departures in this
      // minute have left. They count as waiting from this instant onward.
      const ins=incoming[t];
      for (let i=0; i<ins.length; i++) {
        const h=ins[i], j=h.j;
        if (!caps[j]) continue;
        const off=j*N;
        let drop=0;
        for (let d=0; d<N; d++) {
          const x=on[off+d];
          if (!x || !(rule[h.offset+d]&ALIGHT)) continue;
          drop+=x;
          on[off+d]=0;
          if (d===h.v) arrived+=x;
          else {
            pending.push(h.v*N+d,x);
            transfers+=x;
            stock[h.v]+=x;
          }
        }
        riding-=drop;
        alight[j][h.k+1]=drop;
      }
      const outs=outgoing[t];
      for (let i=0; i<outs.length; i++) {
        const h=outs[i], j=h.j, capacity=caps[j];
        if (!capacity) continue;
        const origin=h.u*N, off=j*N;
        let through=0, want=0;
        for (let d=0; d<N; d++) {
          through+=on[off+d];
          if (rule[h.offset+d]&BOARD) want+=platform[origin+d];
        }
        const take=Math.min(want,Math.max(0,capacity-through));
        if (take>0) {
          const share=take/want;
          for (let d=0; d<N; d++) {
            if (!(rule[h.offset+d]&BOARD)) continue;
            const x=platform[origin+d]*share;
            platform[origin+d]-=x;
            on[off+d]+=x;
          }
          stock[h.u]-=take;
          boardings+=take;
          riding+=take;
        }
        const mass=through+take;
        if (mass>capacity+1e-6) throw Error('Capacity exceeded on '+trips[j].id);
        board[j][h.k]=take;
        load[j][h.k]=mass;
        denied[j][h.k]=want-take;
        refusals+=want-take;
        maxLoad=Math.max(maxLoad,mass);
      }
      for (let i=0; i<pending.length; i+=2) platform[pending[i]]+=pending[i+1];
      pending.length=0;
      let waiting=0;
      for (let u=0; u<N; u++) {
        if (stock[u]<-1e-6) throw Error('Negative queue at '+stops[u].id);
        const x=Math.max(0,stock[u]);
        q[u][t]=x;
        waiting+=x;
      }
      if (Math.abs(entered-arrived-waiting-riding)>1e-5 || riding< -1e-6)
        throw Error('Passenger balance failed at minute '+t);
      totals.entered[t]=entered;
      totals.arrived[t]=arrived;
      totals.waiting[t]=waiting;
      totals.riding[t]=Math.max(0,riding);
      totals.boardings[t]=boardings;
      totals.denied[t]=refusals;
      if (waiting>peak) { peak=waiting; peakTime=t; }
      unserved=waiting;
    }
    if (Math.abs(entered-total)>1e-5 || Math.abs(riding)>1e-5 ||
        Math.abs(boardings-arrived-transfers)>1e-5)
      throw Error('Service-day balance failed');
    const wait=waitByStation.reduce((a,b)=>a+b,0);
    const summary={entered,arrived,unserved,boardings,transfers,wait,peak,peakTime,
                   denied:refusals,maxLoad,activeTrips};
    return {summary,q,waitByStation,totals,load,board,alight,denied};
  };
}
if (typeof module!=='undefined' && module.exports) module.exports=createEngine;
