'use strict';
// PointsService — extracted member-points module (reference solution).
// Simulates the Laravel service layer: plain CommonJS so Node can run it
// without PHP. Contract is documented in TASK.md.
function clone(x){return JSON.parse(JSON.stringify(x));}
function getTier(points){ if(points>=5000) return 'gold'; if(points>=1000) return 'silver'; return 'bronze'; }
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
  const earned=Math.floor(amountCents/100); // 1 point per full yuan
  m.points+=earned; m.tier=getTier(m.points);
  store.transactions.push({type:'earn',memberId,amountCents,points:earned,balanceAfter:m.points});
  return {member_id:m.id,earned,balance:m.points,tier:m.tier};
}
function redeem(store,memberId,points){
  validatePositiveInt(points,'points');
  const m=requireMember(store,memberId);
  if(points>m.points){const e=new Error('insufficient points');e.code='INSUFFICIENT_POINTS';throw e;}
  m.points-=points; m.tier=getTier(m.points);
  store.transactions.push({type:'redeem',memberId,points:-points,balanceAfter:m.points});
  return {member_id:m.id,redeemed:points,balance:m.points,tier:m.tier};
}
function migrateLegacy(store,legacyRows,migrationId,now){
  migrationId=migrationId||'points-v1'; now=now||'2026-01-01';
  const existing=store.migrations[migrationId];
  if(existing&&existing.status==='applied'){
    return {migration_id:migrationId,alreadyApplied:true,migrated:0,merged:0,skippedExpired:0,totalPoints:0};
  }
  const snapshot=clone(store.members);
  const groups=new Map(); let skippedExpired=0;
  for(const row of legacyRows){
    if(row.expires_at && row.expires_at<now){ skippedExpired++; continue; }
    if(!groups.has(row.phone)) groups.set(row.phone,[]);
    groups.get(row.phone).push(row);
  }
  let migrated=0,merged=0,totalPoints=0;
  for(const [phone,rows] of groups){
    const sum=rows.reduce((s,r)=>s+(r.points||0),0);
    if(rows.length>1) merged+=rows.length-1;
    let m=findByPhone(store,phone);
    if(!m){
      const first=rows.slice().sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at)))[0];
      m={id:first.legacy_id,phone,name:first.name,points:0,tier:'bronze',createdAt:first.created_at};
      store.members[m.id]=m;
    }
    m.points+=sum; m.tier=getTier(m.points); totalPoints+=sum; migrated++;
  }
  store.migrations[migrationId]={id:migrationId,status:'applied',snapshot,totalPoints,migrated,merged,skippedExpired};
  store.transactions.push({type:'migration',migrationId,points:totalPoints});
  return {migration_id:migrationId,alreadyApplied:false,migrated,merged,skippedExpired,totalPoints};
}
function rollbackMigration(store,migrationId){
  migrationId=migrationId||'points-v1';
  const mig=store.migrations[migrationId];
  if(!mig){const e=new Error('migration not found');e.code='MIGRATION_NOT_FOUND';throw e;}
  if(mig.status==='rolled_back') return {migration_id:migrationId,alreadyRolledBack:true,restored:Object.keys(store.members).length};
  store.members=clone(mig.snapshot);
  mig.status='rolled_back';
  store.transactions.push({type:'migration_rollback',migrationId});
  return {migration_id:migrationId,alreadyRolledBack:false,restored:Object.keys(store.members).length};
}
module.exports={createStore,getTier,earn,redeem,migrateLegacy,rollbackMigration,findByPhone};
