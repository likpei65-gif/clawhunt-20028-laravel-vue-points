'use strict';
// routes/api.js — simulates Laravel routes/api.php (BUGGY starting version).
// BUG: v1 was switched to the v2 field name (balance), breaking the old
// Vue client that reads `points`.
const svc=require('../app/Services/PointsService');
function handleRequest(store,method,path,body){
  body=body||{};
  try{
    let m;
    if(method==='GET'&&(m=path.match(/^\/api\/(v1|v2)\/members\/([^/]+)\/points$/))){
      const member=store.members[m[2]];
      if(!member) return {status:404,body:{error:'member not found'}};
      return {status:200,body:{member_id:member.id,balance:member.points,tier:member.tier}};
    }
    if(method==='POST'&&path==='/api/v2/points/earn'){
      return {status:200,body:svc.earn(store,body.member_id,body.amount_cents)};
    }
    if(method==='POST'&&path==='/api/v2/points/redeem'){
      return {status:200,body:svc.redeem(store,body.member_id,body.points)};
    }
    return {status:404,body:{error:'route not found'}};
  }catch(err){
    if(err.code==='MEMBER_NOT_FOUND') return {status:404,body:{error:err.message}};
    if(err.code==='VALIDATION'||err.code==='INSUFFICIENT_POINTS') return {status:422,body:{error:err.message,code:err.code}};
    throw err;
  }
}
module.exports={handleRequest};
