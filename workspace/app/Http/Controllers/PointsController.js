'use strict';
// app/Http/Controllers/PointsController.js — simulates the Laravel
// controller. Thin layer: delegates to PointsService, no business rules.
const svc=require('../../Services/PointsService');
class PointsController{
  constructor(store){ this.store=store; }
  show(memberId){
    const m=this.store.members[memberId];
    if(!m) return {status:404,body:{error:'member not found'}};
    return {status:200,body:{member_id:m.id,balance:m.points,tier:m.tier}};
  }
  earn(body){ return {status:200,body:svc.earn(this.store,body.member_id,body.amount_cents)}; }
  redeem(body){ return {status:200,body:svc.redeem(this.store,body.member_id,body.points)}; }
}
module.exports={PointsController};
