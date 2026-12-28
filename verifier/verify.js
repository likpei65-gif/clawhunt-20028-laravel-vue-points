#!/usr/bin/env node
'use strict';
// Independent verifier: Node stdlib only, checks behaviour not source text
// (except structure / no-credential scan). Usage: node verifier/verify.js [workspaceDir]
const fs=require('fs'); const path=require('path');
const target=path.resolve(process.argv[2]||path.join(__dirname,'..','workspace'));
let passed=0,failed=0;
function check(name,ok,detail){ if(ok){passed++;console.log('[PASS] '+name+(detail?' — '+detail:''));} else {failed++;console.log('[FAIL] '+name+(detail?' — '+detail:''));} }
function load(rel){ const r=require.resolve(path.join(target,rel)); delete require.cache[r]; return require(r); }
console.log('Verifying target workspace: '+target); console.log('Node: '+process.version); console.log('');

const required=['package.json','app/Http/Controllers/PointsController.js','app/Services/PointsService.js','app/Models/Member.js','database/migrations/migrate_points.js','database/seeders/seed.js','routes/api.js','resources/js/api/points.js','resources/js/components/PointsPanel.vue','scripts/start.js','scripts/repro.js'];
const missing=required.filter(f=>!fs.existsSync(path.join(target,f)));
check('structure: Laravel+Vue layout files exist',missing.length===0,missing.length?'missing '+missing.join(', '):required.length+' files');

let svc,api,vue,seed,migration;
try{ svc=load('app/Services/PointsService.js'); api=load('routes/api.js'); vue=load('resources/js/api/points.js'); seed=load('database/seeders/seed.js'); migration=load('database/migrations/migrate_points.js'); check('modules load under Node',true); }
catch(e){ check('modules load under Node',false,String(e.message||e)); }

if(svc){
  // earn / redeem / tier
  let s=svc.createStore([{id:'a',phone:'13800000001',name:'A',points:100}]);
  check('earn: 199c earns 1 (floor, full yuan only)',svc.earn(s,'a',199).earned===1);
  check('earn: 99c earns 0',svc.earn(s,'a',99).earned===0);
  check('earn: 10000c earns 100',svc.earn(s,'a',10000).earned===100);
  let threw=false; try{svc.earn(s,'a',0);}catch(e){threw=e.code==='VALIDATION';} check('earn: non-positive amount rejected',threw);
  threw=false; try{svc.earn(s,'ghost',100);}catch(e){threw=e.code==='MEMBER_NOT_FOUND';} check('earn: unknown member rejected',threw);
  const balBefore=s.members.a.points;
  threw=false; try{svc.redeem(s,'a',balBefore+1);}catch(e){threw=e.code==='INSUFFICIENT_POINTS';}
  check('redeem: over-balance rejected',threw);
  check('redeem: balance unchanged after rejection',s.members.a.points===balBefore,'balance='+s.members.a.points);
  check('redeem: exact balance allowed, never negative',svc.redeem(s,'a',balBefore).balance===0);
  check('tier: 999 bronze / 1000 silver',svc.getTier(999)==='bronze'&&svc.getTier(1000)==='silver');
  check('tier: 4999 silver / 5000 gold',svc.getTier(4999)==='silver'&&svc.getTier(5000)==='gold');

  // migration
  s=svc.createStore(seed.seedMembers);
  const r1=svc.migrateLegacy(s,seed.legacyRows,'points-v1','2026-01-01');
  const alice=svc.findByPhone(s,'13800000001');
  check('migration: duplicate phone merged (800+400=1200)',!!alice&&alice.points===1200,alice?('points='+alice.points):'no alice');
  check('migration: exactly one row per phone',Object.values(s.members).filter(m=>m.phone==='13800000001').length===1);
  check('migration: expired points excluded',!svc.findByPhone(s,'13800000003'));
  check('migration: existing member topped up (200+300=500)',s.members['m-existing'].points===500,'points='+s.members['m-existing'].points);
  check('migration: gold tier after migration (6000)',svc.findByPhone(s,'13800000002').tier==='gold');
  check('migration: merged/skipped reported',r1.merged===1&&r1.skippedExpired===1,JSON.stringify(r1));
  const snapshot=JSON.stringify(s.members);
  const r2=svc.migrateLegacy(s,seed.legacyRows,'points-v1','2026-01-01');
  check('migration: rerun idempotent (alreadyApplied)',r2.alreadyApplied===true);
  check('migration: rerun does not double-count',JSON.stringify(s.members)===snapshot);

  // rollback
  let rbOk=true,rb; try{rb=svc.rollbackMigration(s,'points-v1');}catch(e){rbOk=false;}
  check('rollback: runs without error',rbOk,rb?JSON.stringify(rb):'threw');
  check('rollback: restores pre-migration members',Object.keys(s.members).length===1&&s.members['m-existing'].points===200,JSON.stringify(Object.values(s.members).map(m=>m.id+':'+m.points)));
  let rb2Ok=true; try{const r=svc.rollbackMigration(s,'points-v1'); rb2Ok=r.alreadyRolledBack===true;}catch(e){rb2Ok=false;}
  check('rollback: second rollback is a no-op',rb2Ok);
  threw=false; try{svc.rollbackMigration(s,'nope');}catch(e){threw=e.code==='MIGRATION_NOT_FOUND';}
  check('rollback: unknown migration rejected',threw);
  // migration up/down wrappers
  s=svc.createStore(seed.seedMembers); migration.up(s);
  check('migration wrapper up() migrates',svc.findByPhone(s,'13800000001').points===1200);
  let downOk=true; try{migration.down(s);}catch(e){downOk=false;}
  check('migration wrapper down() rolls back',downOk&&Object.keys(s.members).length===1);

  // API compat
  s=svc.createStore(seed.seedMembers); svc.migrateLegacy(s,seed.legacyRows,'points-v1','2026-01-01');
  const v1=api.handleRequest(s,'GET','/api/v1/members/legacy-1/points');
  check('api v1: legacy `points` field preserved',v1.status===200&&v1.body.points===1200,JSON.stringify(v1.body));
  const v2=api.handleRequest(s,'GET','/api/v2/members/legacy-1/points');
  check('api v2: new `balance` field',v2.status===200&&v2.body.balance===1200,JSON.stringify(v2.body));
  check('api: unknown member 404',api.handleRequest(s,'GET','/api/v1/members/ghost/points').status===404);
  check('api: unknown route 404',api.handleRequest(s,'GET','/api/v9/x').status===404);
  check('api: earn validation 422',api.handleRequest(s,'POST','/api/v2/points/earn',{member_id:'legacy-1',amount_cents:-5}).status===422);
  check('api: redeem over-balance 422',api.handleRequest(s,'POST','/api/v2/points/redeem',{member_id:'legacy-1',points:999999}).status===422);
  check('api: earn+redeem happy path',api.handleRequest(s,'POST','/api/v2/points/earn',{member_id:'legacy-1',amount_cents:500}).body.balance===1205&&api.handleRequest(s,'POST','/api/v2/points/redeem',{member_id:'legacy-1',points:205}).body.balance===1000);

  // Vue client compat
  let vueOk=true; try{ vueOk=vue.normalizePointsResponse({member_id:'x',points:1200,tier:'silver'}).points===1200; }catch(e){vueOk=false;}
  check('vue client: accepts legacy v1 payload',vueOk);
  check('vue client: accepts v2 payload',vue.normalizePointsResponse({member_id:'x',balance:42,tier:'bronze'}).points===42);
  threw=false; try{vue.normalizePointsResponse({member_id:'x'});}catch(e){threw=true;}
  check('vue client: rejects payload without points/balance',threw);

  // seed integrity + no credentials
  check('seed: synthetic legacy rows present',Array.isArray(seed.legacyRows)&&seed.legacyRows.length>=5);
  const vueFile=fs.readFileSync(path.join(target,'resources/js/components/PointsPanel.vue'),'utf8');
  check('vue component: template+script present',vueFile.includes('<template>')&&vueFile.includes('<script>'));
  let credHits=[];
  (function walk(d){ for(const e of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,e.name); if(e.isDirectory())walk(p); else if(/\.(js|vue|json|md)$/.test(e.name)){ const t=fs.readFileSync(p,'utf8'); if(/(api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{8,}['"]/i.test(t)) credHits.push(path.relative(target,p)); } } })(target);
  check('no hard-coded credentials in workspace',credHits.length===0,credHits.join(', '));
}
console.log(''); console.log('Result: '+passed+' passed, '+failed+' failed');
process.exit(failed===0?0:1);
