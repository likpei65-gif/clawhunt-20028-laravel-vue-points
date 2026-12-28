'use strict';
// PointsService — extracted member-points module (BUGGY starting version).
// Known defects are described in TASK.md; fix this file (and routes/api.js,
// resources/js/api/points.js) without changing the public API.
function clone(x){return JSON.parse(JSON.stringify(x));}
function getTier(points){ if(points>5000) return 'gold'; if(points>1000) return 'silver'; return 'bronze'; }
function createStore(seedMembers){
  const store={members:{},transactions:[],migrations:{}};
  for(const m of (seedMembers||[])){
    store.members[m.id]={id:m.id,phone:m.phone,name:m.name,points:m.points||0,tier:getTier(m.points||0),createdAt:m.createdAt||'2025-01-01'};
  }
  return store;
}
function findByPhone(store,phone){ return Object.values(store.members).find(m=>m.phone===phone)||null; }
function requireMember(store,id){ const m=store.members[id]; if(!m){const e=new Error('member not found');e.code='MEMBER_NOT_FOUND';throw e;} return m; }
function validatePositiveInt(v,label){ if(!Number.isInteger(v)||v<=0){const e=new Error(label+' must be a positive integer');e.code='VALIDATION';throw e;} }
function earn(store,memberId,amountCents){
  validatePositiveInt(amountCents,'amountCents');
  const m=requireMember(store,memberId);
  const earned=Math.round(amountCents/100); // BUG: rounds up partial yuan
  m.points+=earned; m.tier=getTier(m.points);
  store.transactions.push({type:'earn',memberId,amountCents,points:earned,balanceAfter:m.points});
  return {member_id:m.id,earned,balance:m.points,tier:m.tier};
}
function redeem(store,memberId,points){
  validatePositiveInt(points,'points');
  const m=requireMember(store,memberId);
  // BUG: no insufficient-balance guard; balance can go negative.
  m.points-=points; m.tier=getTier(m.points);
  store.transactions.push({type:'redeem',memberId,points:-points,balanceAfter:m.points});
  return {member_id:m.id,redeemed:points,balance:m.points,tier:m.tier};
}
function migrateLegacy(store,legacyRows,migrationId,now){
  migrationId=migrationId||'points-v1'; now=now||'2026-01-01';
  // BUG: no idempotency ledger check (rerun double-counts), no duplicate
  // phone merge, expired rows migrated as active, no snapshot for rollback.
  let migrated=0,totalPoints=0;
  for(const row of legacyRows){
    let id=row.legacy_id;
    if(store.members[id]) id=id+'-dup'+migrated;
    store.members[id]={id,phone:row.phone,name:row.name,points:row.points||0,tier:getTier(row.points||0),createdAt:row.created_at};
    totalPoints+=row.points||0; migrated++;
  }
  store.migrations[migrationId]={id:migrationId,status:'applied',totalPoints};
  return {migration_id:migrationId,alreadyApplied:false,migrated,merged:0,skippedExpired:0,totalPoints};
}
function rollbackMigration(store,migrationId){
  // BUG: rollback script was never written during the split.
  const e=new Error('rollback not implemented'); e.code='ROLLBACK_NOT_IMPLEMENTED'; throw e;
}
module.exports={createStore,getTier,earn,redeem,migrateLegacy,rollbackMigration,findByPhone};
