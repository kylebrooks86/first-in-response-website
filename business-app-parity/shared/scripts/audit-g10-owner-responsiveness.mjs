/** G10 opt-in timing instrumentation for the existing authenticated, disposable
 * built-QA owner visual section sweep. No additional navigation or data writes.
 * Import and call in place of exerciseBuiltOwnerVisualSections in the reconciled
 * local runner only. Not a standalone hosted or physical iPhone benchmark.
 */
import assert from 'node:assert/strict';
import {exerciseBuiltOwnerVisualSections} from './test-qa-built-owner-visual-sections.mjs';

export function percentile(values,p){
  if(!values.length)return null;
  assert.ok(values.every(v=>Number.isFinite(v)&&v>=0)&&p>0&&p<=1);
  const a=[...values].sort((a,b)=>a-b);
  return Math.round(a[Math.ceil(p*a.length)-1]*10)/10;
}
export function summarize(samples,expected=54){
  const values=samples.filter(s=>s.status==='observed').map(s=>s.ms);
  const p95=percentile(values,.95);
  return {expected,observed:values.length,incomplete:samples.filter(s=>s.status!=='observed').length,
    p50Ms:percentile(values,.5),p95Ms:p95,maxMs:values.length?Math.round(Math.max(...values)*10)/10:null,
    reviewRequired:samples.length!==expected||values.length!==expected||p95===null||p95>500||Math.max(...values)>1000};
}

export async function exerciseTimedOwnerVisualSections({page,check}){
  const origin=new URL(page.url());
  assert.equal(origin.protocol,'http:','Only disposable HTTP loopback allowed');
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(origin.hostname),'Refuse hosted app');
  assert.equal(await page.locator('.app-shell[data-app-ready="true"]').count(),1,'Authenticated built owner fixture required');
  await page.evaluate(()=>{
    if(window.__fireG10Timing)throw Error('Timing probe already active');
    const selectors={'Customers':'.customers-view','Estimates':'.workspace-view','Schedule':'.schedule-view',
      'Follow-ups':'.followups-view','Invoices':'.invoices-view','Payments':'.payments-view',
      'Business':'.workspace-view','Insights':'.insights-view','Settings':'.settings-view'};
    const samples=[],longTasks=[];
    let pending=null,frame=0,observer=null;
    const begin=performance.now();
    const supported=typeof PerformanceObserver==='function'&&PerformanceObserver.supportedEntryTypes?.includes('longtask')===true;
    if(supported){
      observer=new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.startTime>=begin)longTasks.push(e.duration);});
      observer.observe({type:'longtask',buffered:false});
    }
    const finish=(status,ms=null)=>{
      if(!pending)return;
      const {label,width,height,theme}=pending;samples.push({label,width,height,theme,status,ms});pending=null;
    };
    const tick=()=>{
      if(!pending)return;
      const elapsed=performance.now()-pending.start;
      if(elapsed>12000){finish('timeout');return;}
      const selected=[...document.querySelectorAll('.sidebar nav button[aria-current="page"]')];
      const view=document.querySelector(selectors[pending.label]);
      const r=view?.getBoundingClientRect();
      const visible=Boolean(r&&r.width>0&&r.height>0&&getComputedStyle(view).visibility!=='hidden'&&getComputedStyle(view).display!=='none');
      if(selected.length===1&&selected[0].querySelector('span')?.textContent.trim()===pending.label&&visible){
        if(pending.seen){finish('observed',elapsed);return;}
        pending.seen=true;
      }else pending.seen=false;
      frame=requestAnimationFrame(tick);
    };
    const onClick=event=>{
      const b=event.target instanceof Element?event.target.closest('.sidebar nav button,.bottom-nav button'):null;
      const label=b?.querySelector('span')?.textContent.trim();
      if(!label||!Object.hasOwn(selectors,label))return;
      if(pending){cancelAnimationFrame(frame);finish('interrupted');}
      pending={label,start:performance.now(),width:innerWidth,height:innerHeight,theme:document.documentElement.dataset.theme||'unknown',seen:false};
      frame=requestAnimationFrame(tick);
    };
    document.addEventListener('click',onClick,true);
    window.__fireG10Timing={
      completedCount:()=>samples.length,
      stop(){
        document.removeEventListener('click',onClick,true);cancelAnimationFrame(frame);finish('interrupted');
        if(observer){for(const e of observer.takeRecords())if(e.startTime>=begin)longTasks.push(e.duration);observer.disconnect();}
        return {samples,longTasks:supported?longTasks:null};
      }
    };
  });
  let result;
  const expected=[];
  try{
    // Existing visual assertions and navigation, not another full audit loop.
    // A fast test runner may otherwise click the next item before the two-frame
    // observation finishes. Wait for this exact observation, not a fixed delay.
    await exerciseBuiltOwnerVisualSections({page,check,afterTransition:async target=>{
      expected.push(target);
      await page.waitForFunction(count=>window.__fireG10Timing.completedCount()>=count,expected.length,{timeout:13000});
    }});
  }finally{
    result=await page.evaluate(()=>{const data=window.__fireG10Timing.stop();delete window.__fireG10Timing;return data;});
  }
  const totals=summarize(result.samples);
  const matchedMatrix=expected.length===54&&result.samples.length===54&&expected.every((target,i)=>{
    const sample=result.samples[i];
    return sample.label===target.label&&sample.width===target.width&&sample.height===target.height&&sample.theme===target.theme;
  });
  const report={scope:'local authenticated synthetic Chromium; click to two visible animation frames; NOT INP or data-ready timing',
    ...totals,matchedMatrix,reviewRequired:totals.reviewRequired||!matchedMatrix,samples:result.samples,longTasks:result.longTasks===null?null:{count:result.longTasks.length,maxMs:result.longTasks.length?Math.round(Math.max(...result.longTasks)*10)/10:0}};
  console.log('FIRE_G10_RESPONSIVENESS '+JSON.stringify(report));
  // Missing timing coverage is a test failure; budget exceedance is an explicit
  // review flag, not a flaky universal CI hard threshold.
  check(totals.observed===54&&totals.incomplete===0&&matchedMatrix,'All 54 existing navigation transitions have matching timing observations');
  return report;
}
