'use strict';
// Vue-side API client (BUGGY starting version): only understands the new
// v2 `balance` field, so legacy v1 responses render as an error.
function normalizePointsResponse(payload){
  if(!payload||typeof payload!=='object') throw new Error('invalid payload');
  if(typeof payload.balance!=='number') throw new Error('missing points/balance');
  return {memberId:payload.member_id,points:payload.balance,tier:payload.tier};
}
module.exports={normalizePointsResponse};
