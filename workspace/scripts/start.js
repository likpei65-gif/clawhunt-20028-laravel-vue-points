'use strict';
// One-click start (no PHP/Laravel needed): seed -> migrate -> demo flow.
const svc=require('../app/Services/PointsService');
const {seedMembers,legacyRows}=require('../database/seeders/seed');
const {handleRequest}=require('../routes/api');
const store=svc.createStore(seedMembers);
console.log('seeded members:',Object.keys(store.members).length);
console.log('migration:',svc.migrateLegacy(store,legacyRows,'points-v1','2026-01-01'));
console.log('v1 legacy-1:',handleRequest(store,'GET','/api/v1/members/legacy-1/points'));
console.log('v2 legacy-1:',handleRequest(store,'GET','/api/v2/members/legacy-1/points'));
console.log('earn 250c:',handleRequest(store,'POST','/api/v2/points/earn',{member_id:'legacy-1',amount_cents:250}));
console.log('redeem 100:',handleRequest(store,'POST','/api/v2/points/redeem',{member_id:'legacy-1',points:100}));
console.log('START OK');
