'use strict';
// database/migrations/migrate_points.js — simulates a Laravel migration
// with up()/down(). up = migrate legacy points, down = rollback.
const svc=require('../../app/Services/PointsService');
const {legacyRows}=require('../seeders/seed');
function up(store){ return svc.migrateLegacy(store,legacyRows,'points-v1','2026-01-01'); }
function down(store){ return svc.rollbackMigration(store,'points-v1'); }
module.exports={up,down};
