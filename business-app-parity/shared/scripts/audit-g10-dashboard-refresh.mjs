/** G10 local synthetic dashboard read-burst probe. Passive request observation;
 * no intercepted requests, data writes, response bodies, headers or URL queries retained.
 * Run on the reconciled built QA fixture after its existing return to Home.
 * Synthetic focus/visibility events are not a physical iPhone or hosted benchmark.
 */
import assert from 'node:assert/strict';
import {assertLocalAuditFixture} from './audit-g10-local-fixture.mjs';
export const FEEDS=Object.freeze(['/api/tasks','/api/dashboard-yard-signs','/api/door-knocking/followups','/api/dashboard-review-checks','/api/payment-closeouts']);
export function createFeedTracker(origin,now=()=>performance.now()){
  const active=new Map();
  const rows=new Map(FEEDS.map(path=>[path,{path,started:0,finished:0,failed:0,httpErrors:0,peakConcurrent:0,overlappingStarts:0,maxMs:0}]));
  function begin(key,url,method){
    if(method!=='GET'||active.has(key))return false;
    let u;try{u=new URL(url);}catch{return false;}
    if(u.origin!==origin||!rows.has(u.pathname))return false;
    const row=rows.get(u.pathname);
    const concurrent=[...active.values()].filter(a=>a.path===u.pathname).length;
    row.started++;if(concurrent)row.overlappingStarts++;
    row.peakConcurrent=Math.max(row.peakConcurrent,concurrent+1);
    active.set(key,{path:u.pathname,start:now(),status:null});
    return true;
  }
  function response(key,status){const a=active.get(key);if(a)a.status=status;}
  function end(key,failed=false){
    const a=active.get(key);if(!a)return false;
    active.delete(key);
    const row=rows.get(a.path);
    if(failed)row.failed++;else{row.finished++;if(a.status===null||a.status>=400||a.status<200)row.httpErrors++;}
    row.maxMs=Math.max(row.maxMs,Math.round(Math.max(0,now()-a.start)*10)/10);
    return true;
  }
  function report(){
    return [...rows.values()].map(row=>({...row,pending:row.started-row.finished-row.failed}));
  }
  return {begin,response,end,report};
}
export async function exerciseDashboardRefreshBurst({page,check,fixtureOrigin}){
  const url=new URL(page.url());
  assertLocalAuditFixture(url,fixtureOrigin);
  assert.equal(await page.locator('.app-shell[data-app-ready="true"]').count(),1,'Authenticated synthetic owner required');
  assert.ok(await page.locator('.dashboard-view').isVisible(),'Existing Home fixture required');
  assert.equal(await page.evaluate(()=>document.visibilityState),'visible');
  const tracker=createFeedTracker(url.origin);
  const onRequest=req=>tracker.begin(req,req.url(),req.method());
  const onResponse=res=>tracker.response(res.request(),res.status());
  const onFinished=req=>tracker.end(req);
  const onFailed=req=>tracker.end(req,true);
  const listeners=[['request',onRequest],['response',onResponse],['requestfinished',onFinished],['requestfailed',onFailed]];
  for(const [event,fn] of listeners)page.on(event,fn);
  let timedOut=false;
  try{
    // Two signals in the same turn model an app return. Do not dispatch save
    // events or mutate customer, payment, or provider state.
    await page.evaluate(()=>{
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const deadline=performance.now()+12000;
    while(!tracker.report().every(row=>row.started>0&&row.pending===0)){
      if(performance.now()>=deadline){timedOut=true;break;}
      await new Promise(resolve=>setTimeout(resolve,25));
    }
  }finally{
    for(const [event,fn] of listeners)page.off(event,fn);
  }
  const rows=tracker.report();
  const complete=!timedOut&&rows.every(row=>row.started>0&&row.pending===0);
  const report={scope:'local authenticated synthetic Chromium; two same-turn focus/visibility events; observed HTTP reads only, not data-ready render or physical-device timings',complete,timedOut,feeds:rows,overlapObserved:rows.some(row=>row.overlappingStarts>0),reviewRequired:!complete||rows.some(row=>row.failed>0||row.httpErrors>0||row.overlappingStarts>0)};
  console.log('FIRE_G10_DASHBOARD_REFRESH '+JSON.stringify(report));
  check(complete,'Five dashboard feeds observed and settled after synthetic return burst');
  return report;
}
