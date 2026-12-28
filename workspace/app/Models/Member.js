'use strict';
// app/Models/Member.js — simulates the Laravel Eloquent model shape.
// Points logic must NOT live here after the split; it belongs to
// app/Services/PointsService.js.
const fillable=['phone','name','points','tier'];
module.exports={fillable,table:'members'};
