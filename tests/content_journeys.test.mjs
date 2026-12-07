import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {journeyById,allJourneys} from '../build/packages/learning-engine/journeys.js';

describe('Content-defined journeys (Phase 3)', ()=>{
 it('resolves built-in journeys with no release parameter', ()=>{
  const journey=journeyById('get-a-drink');
  assert.ok(journey,'Should find built-in journey without release');
  assert.equal(journey.id,'get-a-drink');
 });

 it('resolves catalog-defined journey from release.journeys', ()=>{
  const release={
   id:'release-1',
   journeys:[
    {
     id:'custom-journey-1',
     title:'Custom Journey',
     purpose:'Test custom journey',
     scene:'Test scene',
     sequence:['item-1','item-2']
    }
   ]
  };

  const journey=journeyById('custom-journey-1',release);

  assert.ok(journey,'Should find catalog-defined journey');
  assert.equal(journey.id,'custom-journey-1');
  assert.equal(journey.title,'Custom Journey');
 });

 it('falls back to built-in when journey not in catalog', ()=>{
  const release={
   id:'release-1',
   journeys:[{
    id:'custom-journey-1',
    title:'Custom',
    purpose:'Test',
    scene:'Scene',
    sequence:['item-1']
   }]
  };

  const journey=journeyById('get-a-drink',release);

  assert.ok(journey,'Should fall back to built-in journey');
  assert.equal(journey.id,'get-a-drink');
 });

 it('returns undefined for non-existent journey', ()=>{
  const release={
   id:'release-1',
   journeys:[]
  };

  const journey=journeyById('does-not-exist',release);

  assert.equal(journey,undefined,'Should return undefined for missing journey');
 });

 it('allJourneys merges catalog and built-in journeys', ()=>{
  const release={
   id:'release-1',
   journeys:[
    {
     id:'custom-journey-1',
     title:'Custom 1',
     purpose:'Test',
     scene:'Scene',
     sequence:['item-1']
    },
    {
     id:'custom-journey-2',
     title:'Custom 2',
     purpose:'Test',
     scene:'Scene',
     sequence:['item-2']
    }
   ]
  };

  const all=allJourneys(release);

  // Should include built-in EXPERIENCE_JOURNEYS plus catalog journeys
  const customCount=all.filter(j=>j.id.startsWith('custom-journey')).length;
  const builtInCount=all.filter(j=>j.id==='life-water-home').length;

  assert.equal(customCount,2,'Should include both custom journeys');
  assert.equal(builtInCount,1,'Should include built-in journey');
 });

 it('catalog journey overrides built-in when IDs match', ()=>{
  const release={
   id:'release-1',
   journeys:[{
    id:'get-a-drink', // Override built-in
    title:'Custom Get Drink',
    purpose:'Catalog-defined version',
    scene:'Custom Scene',
    sequence:['custom-item-1']
   }]
  };

  const journey=journeyById('get-a-drink',release);

  assert.ok(journey);
  assert.equal(journey.title,'Custom Get Drink','Catalog should override built-in');
  assert.equal(journey.purpose,'Catalog-defined version');
 });
});
