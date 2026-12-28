'use strict';
// Vue-side API client (reference solution): accepts both v1 (`points`)
// and v2 (`balance`) payloads during the migration window.
function normalizePointsResponse(payload){
  if(!payload||typeof payload!=='object') throw new Error('invalid payload');
  const value = payload.points!==undefined ? payload.points : payload.balance;
  if(typeof value!=='number') throw new Error('missing points/balance');
  return {memberId:payload.member_id,points:value,tier:payload.tier};
}
module.exports={normalizePointsResponse};
