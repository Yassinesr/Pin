import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {validateCompatibility,migrateLegacySnapshot,identityCompatible,contextCompatible} from '../build/packages/learning-engine/compatibility.js';

describe('Catalog Lineage Compatibility', ()=>{
 describe('Legacy snapshot migration', ()=>{
  it('migrates schema-1 snapshot with releaseId to lineage fields', ()=>{
   const legacy={
    schema:1,
    catalogId:'catalog-1',
    releaseId:'release-1', // Legacy field
    revision:5,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:1
   };

   const migrated=migrateLegacySnapshot(legacy,release);

   assert.equal(migrated.lineageId,'lineage-1','Should set lineageId from release');
   assert.equal(migrated.minLineageVersion,1,'Should set minLineageVersion to 1');
   assert.ok(!migrated.releaseId,'Should remove releaseId field');
  });

  it('rejects unrelated releaseId-only snapshots but accepts a matching release', ()=>{
   const raw={schema:1,releaseId:'unknown-release',revision:5,history:[],exposures:[],completedPracticeDates:[],lastCheckAt:null,run:null};
   const release={id:'catalog-1',lineageId:'lineage-1',lineageVersion:1};
   assert.throws(()=>migrateLegacySnapshot(raw,release),/releaseId.*does not match/);
   const migrated=migrateLegacySnapshot({...raw,releaseId:release.id},release);
   assert.equal(migrated.catalogId,release.id);
   assert.equal(migrated.lineageId,release.lineageId);
   assert.ok(!migrated.releaseId);
  });

  it('preserves valid lineage fields without migration', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:2,
    revision:5,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:3
   };

   const result=migrateLegacySnapshot(snapshot,release);

   assert.equal(result.lineageId,'lineage-1','Should preserve existing lineageId');
   assert.equal(result.minLineageVersion,2,'Should preserve existing minLineageVersion');
  });

  it('rejects legacy snapshot from unrelated release', ()=>{
   const legacy={
    schema:1,
    catalogId:'unrelated-catalog',
    releaseId:'unrelated-release-99',
    revision:5,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-2',
    lineageId:'lineage-2',
    lineageVersion:1
   };

   // Should throw because catalogId doesn't match release.id
   assert.throws(
    ()=>migrateLegacySnapshot(legacy,release),
    /catalogId.*does not match/,
    'Should reject snapshot from unrelated catalog'
   );
  });
 });

 describe('Compatibility validation', ()=>{
  it('accepts compatible catalog with matching lineageId', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:2,
    revision:0,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:3
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(result.compatible,'Should be compatible');
  });

  it('rejects incompatible lineageId', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-old',
    minLineageVersion:1,
    revision:0,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-new',
    lineageVersion:1
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(!result.compatible,'Should be incompatible');
   assert.ok(result.reason.includes('lineageId'),'Should mention lineageId in reason');
  });

  it('rejects rollback (release version < minLineageVersion)', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:5,
    revision:0,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:3 // Older than minLineageVersion
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(!result.compatible,'Should reject rollback');
   assert.ok(result.reason.toLowerCase().includes('rollback'),'Should mention rollback in reason');
  });

  it('requires strictly additive compatibility', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:1,
    revision:0,
    history:[],
    exposures:['family-1','family-2'],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:2,
    items:[ // Missing family-2
     {id:'item-1',version:'1',family:'family-1',targetId:'t1',kind:'recognition'}
    ]
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(!result.compatible,'Should reject missing historical family');
   assert.ok(result.reason.includes('family'),'Should mention missing family');
  });
 });

 describe('Identity vs Contextual boundaries', ()=>{
  it('identity profile requires identity lineage', ()=>{
   const identityRelease={
    id:'identity-1',
    lineageId:'identity-lineage',
    learningPolicy:'identity-v1'
   };

   assert.ok(identityCompatible(identityRelease),'Should accept identity release');
  });

  it('contextual profile requires context-v2 policy', ()=>{
   const contextRelease={
    id:'context-1',
    lineageId:'practical-lineage',
    learningPolicy:'context-v2',
    experiencePolicy:'practical-v2'
   };

   assert.ok(contextCompatible(contextRelease),'Should accept context-v2 release');
  });

  it('identity profile rejects contextual catalog', ()=>{
   const contextRelease={
    id:'context-1',
    lineageId:'practical-lineage',
    learningPolicy:'context-v2'
   };

   assert.ok(!identityCompatible(contextRelease),'Should reject non-identity catalog');
  });

  it('contextual profile rejects identity catalog', ()=>{
   const identityRelease={
    id:'identity-1',
    lineageId:'identity-lineage',
    learningPolicy:'identity-v1'
   };

   assert.ok(!contextCompatible(identityRelease),'Should reject non-context catalog');
  });
 });

 describe('Provenance validation', ()=>{
  it('accepts forward-compatible backup with higher minLineageVersion', ()=>{
   const backup={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:4, // Future version
    revision:10,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:4
   };

   const result=validateCompatibility(backup,release);

   assert.ok(result.compatible,'Should accept forward-compatible backup');
  });

  it('allows catalog upgrade within same lineage', ()=>{
   const backup={
    schema:1,
    catalogId:'catalog-1', // Old catalog
    lineageId:'lineage-1',
    minLineageVersion:1,
    revision:0,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-2', // New catalog in same lineage
    lineageId:'lineage-1',
    lineageVersion:2,
    compatibleFrom:1,
    items:[]
   };

   const result=validateCompatibility(backup,release);

   assert.ok(result.compatible,'Should allow cross-catalog upgrade in same lineage');
  });

  it('restores backup with cross-catalog historical events', async ()=>{
   const {validateSnapshot,validateEventProvenance}=await import('../build/packages/learning-engine/compatibility.js');

   const backup={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:1,
    revision:5,
    history:[
     {id:'evt-1',itemId:'item-1',itemVersion:1,familyId:'fam-1',targetId:'tgt-1',modality:'written',releaseId:'catalog-1',occurredAt:'2024-01-01T00:00:00Z',outcome:'correct',hintLevel:0,firstAttempt:true,responseClassification:'native-fluent'},
     {id:'evt-2',itemId:'item-2',itemVersion:1,familyId:'fam-2',targetId:'tgt-2',modality:'written',releaseId:'catalog-2',occurredAt:'2024-01-02T00:00:00Z',outcome:'correct',hintLevel:0,firstAttempt:true,responseClassification:'native-fluent'} // cross-catalog event
    ],
    exposures:['fam-1','fam-2'],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-3',
    lineageId:'lineage-1',
    lineageVersion:3,
    compatibleFrom:1,
    items:[
     {id:'item-1',version:1,family:'fam-1',bank:'practice',targetId:'tgt-1',modality:'written',kind:'recognition'},
     {id:'item-2',version:1,family:'fam-2',bank:'practice',targetId:'tgt-2',modality:'written',kind:'recognition'}
    ]
   };

   // Snapshot compatibility should pass
   const compat=validateCompatibility(backup,release);
   assert.ok(compat.compatible,'Should accept backup with cross-catalog events');

   // Event provenance validation should pass for both same-catalog and cross-catalog events
   assert.ok(validateEventProvenance(backup.history[0],release),'Should validate same-catalog event');
   assert.ok(validateEventProvenance(backup.history[1],release),'Should validate cross-catalog event if item still exists');
  });

  it('rejects forged event metadata', async ()=>{
   const {validateEventProvenance}=await import('../build/packages/learning-engine/compatibility.js');

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:1,
    items:[
     {id:'item-1',version:1,family:'fam-1',bank:'practice',targetId:'tgt-1',modality:'written',kind:'recognition'}
    ]
   };

   // Event with wrong familyId
   const badFamily={id:'evt-1',itemId:'item-1',itemVersion:1,familyId:'wrong-family',targetId:'tgt-1',modality:'written',releaseId:'catalog-1',occurredAt:'2024-01-01T00:00:00Z',outcome:'correct',hintLevel:0,firstAttempt:true,responseClassification:'native-fluent'};
   assert.ok(!validateEventProvenance(badFamily,release),'Should reject forged familyId');

   // Event with wrong targetId
   const badTarget={id:'evt-2',itemId:'item-1',itemVersion:1,familyId:'fam-1',targetId:'wrong-target',modality:'written',releaseId:'catalog-1',occurredAt:'2024-01-01T00:00:00Z',outcome:'correct',hintLevel:0,firstAttempt:true,responseClassification:'native-fluent'};
   assert.ok(!validateEventProvenance(badTarget,release),'Should reject forged targetId');

   // Event for non-existent item
   const badItem={id:'evt-3',itemId:'non-existent',itemVersion:1,familyId:'fam-1',targetId:'tgt-1',modality:'written',releaseId:'catalog-1',occurredAt:'2024-01-01T00:00:00Z',outcome:'correct',hintLevel:0,firstAttempt:true,responseClassification:'native-fluent'};
   assert.ok(!validateEventProvenance(badItem,release),'Should reject event for non-existent item');
  });
 });

 describe('Session boundary validation', ()=>{
  it('validates snapshot at session start', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:1,
    revision:0,
    history:[],
    exposures:[],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:null
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:2,
    items:[]
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(result.compatible,'Session start should validate successfully');
  });

  it('validates active run resumption with journey catalog', ()=>{
   const snapshot={
    schema:1,
    catalogId:'catalog-1',
    lineageId:'lineage-1',
    minLineageVersion:1,
    revision:0,
    history:[],
    exposures:['family-1'],
    completedPracticeDates:[],
    lastCheckAt:null,
    run:{
     id:'run-1',
     seed:'seed',
     stage:'practice',
     plan:[{itemId:'item-1',version:'1',options:[0,1,2,3]}],
     cursor:0,
     events:[],
     hint:0,
     feedback:false,
     probeComplete:false,
     early:false,
     draft:null,
     journeyId:'custom-journey-1',
     journeyPolicy:'practical-v2'
    }
   };

   const release={
    id:'catalog-1',
    lineageId:'lineage-1',
    lineageVersion:1,
    items:[{id:'item-1',version:'1',family:'family-1',targetId:'t1',kind:'recognition'}],
    journeys:[{
     id:'custom-journey-1',
     title:'Custom',
     purpose:'Test',
     scene:'Scene',
     sequence:['item-1']
    }],
    experiencePolicy:'practical-v2',
    learningPolicy:'context-v2'
   };

   const result=validateCompatibility(snapshot,release);

   assert.ok(result.compatible,'Should validate active run with catalog journey');
  });
 });
});
