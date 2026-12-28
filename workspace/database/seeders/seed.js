'use strict';
// Synthetic, fictional seed data only. Phones are invented 138000000xx
// numbers; no real users, credentials, or business data.
const seedMembers=[
  {id:'m-existing',phone:'13800000009',name:'Existing Member',points:200,createdAt:'2025-06-01'}
];
const legacyRows=[
  {legacy_id:'legacy-1',phone:'13800000001',name:'Alice Example',points:800,created_at:'2024-03-01',expires_at:'2027-01-01'},
  {legacy_id:'legacy-2',phone:'13800000001',name:'Alice Example',points:400,created_at:'2024-05-01',expires_at:'2027-01-01'},
  {legacy_id:'legacy-3',phone:'13800000002',name:'Bob Example',points:6000,created_at:'2024-02-01',expires_at:'2027-01-01'},
  {legacy_id:'legacy-4',phone:'13800000003',name:'Carol Example',points:999,created_at:'2024-04-01',expires_at:'2025-12-31'},
  {legacy_id:'legacy-5',phone:'13800000009',name:'Existing Member',points:300,created_at:'2024-01-15',expires_at:'2027-01-01'}
];
module.exports={seedMembers,legacyRows};
