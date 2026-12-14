import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
const ts=createRequire(resolve('business-app-parity/shared/package.json'))(process.env.FIRE_TYPESCRIPT_MODULE||'typescript');
import {prepareDashboard} from './fire-g10-dashboard-retry-overlay.mjs';
const original=readFileSync(process.argv[2],'utf8'),candidate=prepareDashboard(original);let checks=0;
function ok(v){assert.ok(v);checks++;}function eq(a,b){assert.equal(a,b);checks++;}
const parse=s=>ts.createSourceFile('dashboard.tsx',s,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const a=parse(original),b=parse(candidate);eq(b.parseDiagnostics.length,0);
assert.throws(()=>prepareDashboard(original+' '),/hash mismatch/);checks++;
assert.throws(()=>prepareDashboard(candidate),/hash mismatch/);checks++;
const nodes=[];function visit(n){if(ts.isJsxOpeningElement(n)&&n.tagName.getText(b)==='button')nodes.push(n);ts.forEachChild(n,visit)}visit(b);
const get=(n,k)=>n.attributes.properties.find(x=>ts.isJsxAttribute(x)&&x.name.getText(b)===k)?.initializer;
const feeds=[['priorityTaskStatus','setPriorityTaskStatus','taskRefresh','setTaskRefresh','Retry unavailable Business tasks'],['doorStatus','setDoorStatus','doorReload','setDoorReload','Retry unavailable house revisit status'],['signStatus','setSignStatus','signReload','setSignReload','Retry unavailable yard sign status'],['paidReviewStatus','setPaidReviewStatus','paidReviewReload','setPaidReviewReload','Retry unavailable paid-job review requests'],['reviewChecksStatus','setReviewChecksStatus','reviewChecksReload','setReviewChecksReload','Retry unavailable review checks']];
for(const [status,setStatus,counter,reload,label] of feeds){
 const matches=nodes.filter(n=>get(n,'aria-label')?.text===label);eq(matches.length,1);const n=matches[0];
 const handler=get(n,'onClick').expression.getText(b),disabled=get(n,'disabled').expression.getText(b),busy=get(n,'aria-busy').expression.getText(b),visible=n.parent.parent.left.getText(b);
 const calls=[];const ctx={[status]:'error',[counter]:0,[setStatus]:x=>calls.push(['status',x]),[reload]:f=>calls.push(['reload',f(4)])};
 vm.runInNewContext(`(${handler})()`,ctx);eq(JSON.stringify(calls),JSON.stringify([['status','loading'],['reload',5]]));
 eq(vm.runInNewContext(disabled,ctx),false);eq(vm.runInNewContext(visible,ctx),true);
 calls.length=0;ctx[status]='loading';ctx[counter]=1;vm.runInNewContext(`(${handler})()`,ctx);eq(calls.length,0);eq(vm.runInNewContext(disabled,ctx),true);eq(vm.runInNewContext(busy,ctx),true);eq(vm.runInNewContext(visible,ctx),true);
 ctx[counter]=0;eq(vm.runInNewContext(visible,ctx),false);ctx[status]='ready';ctx[counter]=1;eq(vm.runInNewContext(visible,ctx),false);
}
// All 5 actual read effects and every API URL are identical. No network called.
const effects=(f)=>{const out=[];function visit(n){if(ts.isCallExpression(n)&&n.expression.getText(f)==='useEffect'&&/\/api\/(tasks|dashboard-yard-signs|door-knocking\/followups|dashboard-review-checks|payment-closeouts)/.test(n.getText(f)))out.push(n.getText(f));ts.forEachChild(n,visit)}visit(f);return out};
eq(JSON.stringify(effects(a)),JSON.stringify(effects(b)));ok(effects(a).length>=5);
console.log('PASS '+checks+' targeted AST, handler, state, pending and unchanged read-effect assertions');
