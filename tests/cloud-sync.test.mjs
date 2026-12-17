import test from 'node:test';
import assert from 'node:assert/strict';
import {initialSync,syncProgress,acceptCloudCopy} from '../build/packages/local-storage/cloud-sync.js';

class Device {
 snapshot;
 sync=initialSync;
 async cloudState(){return structuredClone({snapshot:this.snapshot,sync:this.sync});}
 async saveCloudState(expected,next,replacement){
  if(expected.epoch!==this.sync.epoch)return false;
  if(replacement){
   if(replacement.expectedRevision!==(this.snapshot?.revision??0))return false;
   this.snapshot=replacement.snapshot;
  }
  this.sync={...next,epoch:expected.epoch+1};
  return true;
 }
}
class Account {
 record=null;
 responseLost=false;
 async read(){return this.record;}
 async save(baseVersion,operation,snapshot){
  if(this.record?.operation===operation)return this.record.version;
  if((this.record?.version??0)!==baseVersion)return null;
  this.record={operation,snapshot,version:baseVersion+1};
  if(this.responseLost){this.responseLost=false;throw Error('Connection closed');}
  return this.record.version;
 }
}
const run=(device,account,replace=true)=>syncProgress(device,account,value=>value,()=>replace);

test('retry an acknowledged cloud write without duplicating it or losing newer offline progress',async()=>{
 const local=new Device(), remote=new Account();
 local.snapshot={revision:1,run:'first'};
 remote.responseLost=true;
 await assert.rejects(run(local,remote),/Connection closed/);
 local.snapshot={revision:2,run:'second'};
 assert.equal(await run(local,remote),'queued');
 assert.equal(remote.record.version,1);
 assert.equal(await run(local,remote),'synced');
 assert.equal(remote.record.version,2);
 assert.equal(remote.record.snapshot.run,'second');
});
test('a personal example resumes in a second device snapshot and stays outside a separate account',async()=>{
 const phone=new Device(), tablet=new Device(), remote=new Account(), other=new Account();
 phone.snapshot={revision:1,journal:{visits:[],personal:[{scene:'coffee',example:'不用谢谢'}]}};
 assert.equal(await run(phone,remote),'synced');
 assert.equal(await run(tablet,remote),'synced');
 assert.deepEqual(tablet.snapshot.journal,phone.snapshot.journal);
 assert.equal(await other.read(),null);
});
test('new device resumes from the cloud and a stale writer keeps its offline copy',async()=>{
 const phone=new Device(), tablet=new Device(), remote=new Account();
 phone.snapshot={revision:1,run:'opening'};
 await run(phone,remote);
 assert.equal(await run(tablet,remote,false),'queued');
 assert.equal(tablet.snapshot,undefined);
 await run(tablet,remote);
 assert.equal(tablet.snapshot.run,'opening');
 phone.snapshot={revision:2,run:'phone'};
 tablet.snapshot={revision:2,run:'tablet'};
 await run(phone,remote);
 assert.equal(await run(tablet,remote),'conflict');
 assert.equal(tablet.snapshot.run,'tablet');
 assert.equal(remote.record.snapshot.run,'phone');
 await acceptCloudCopy(tablet,remote,value=>value);
 assert.equal(tablet.snapshot.run,'phone');
 assert.equal(tablet.snapshot.revision,3);
});
test('an invalid remote snapshot never replaces local data',async()=>{
 const local=new Device(), remote=new Account();
 remote.record={version:1,snapshot:{}};
 await assert.rejects(syncProgress(local,remote,()=>{throw Error('incompatible');},()=>true),/incompatible/);
 assert.equal(local.snapshot,undefined);
 assert.equal(local.sync.version,0);
});
