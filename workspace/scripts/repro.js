'use strict';
// Demonstrates each defect on the starting workspace; after the fix the
// same script should show correct behaviour.
const svc=require('../app/Services/PointsService');
const {seedMembers,legacyRows}=require('../database/seeders/seed');
const {handleRequest}=require('../routes/api');
const {normalizePointsResponse}=require('../resources/js/api/points');

let store=svc.createStore([{id:'a',phone:'13800000001',name:'A',points:0}]);
console.log('earn 199c (expect earned=1):',svc.earn(store,'a',199));
console.log('redeem 9999 from small balance (expect rejection):');
try{ console.log(' ',svc.redeem(store,'a',9999)); }catch(e){ console.log('  rejected:',e.code); }
console.log('tier at exactly 1000 (expect silver):',svc.getTier(1000),' at 5000 (expect gold):',svc.getTier(5000));

store=svc.createStore(seedMembers);
console.log('migration #1:',svc.migrateLegacy(store,legacyRows,'points-v1','2026-01-01'));
console.log('migration #2 rerun (expect alreadyApplied, no double count):',svc.migrateLegacy(store,legacyRows,'points-v1','2026-01-01'));
console.log('members after migration:',Object.values(store.members).map(m=>m.id+'/'+m.phone+'/'+m.points).join(', '));
console.log('v1 response (expect points field):',handleRequest(store,'GET','/api/v1/members/legacy-1/points'));
try{ console.log('vue normalize v1:',normalizePointsResponse({member_id:'legacy-1',points:1200,tier:'silver'})); }
catch(e){ console.log('vue normalize v1 FAILED:',e.message); }
try{ console.log('rollback:',svc.rollbackMigration(store,'points-v1')); console.log('members after rollback:',Object.keys(store.members).join(', ')); }
catch(e){ console.log('rollback FAILED:',e.message); }
