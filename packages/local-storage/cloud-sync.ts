import type {Snapshot} from '../learning-engine/session.js';

export interface CloudRecord {
 version:number;
 snapshot:unknown;
}

export interface CloudProgress {
 read():Promise<CloudRecord|null>;
 save(baseVersion:number, operation:string, snapshot:Snapshot):Promise<number|null>;
}

interface PendingWrite {
 operation:string;
 snapshot:Snapshot;
}

export interface SyncState {
 epoch:number;
 version:number;
 syncedRevision:number;
 pending?:PendingWrite;
}

export interface SyncStore {
 cloudState():Promise<{snapshot?:Snapshot; sync:SyncState}>;
 saveCloudState(expected:SyncState, next:SyncState, replacement?:{expectedRevision:number; snapshot:Snapshot}):Promise<boolean>;
}

export const initialSync:SyncState={epoch:0,version:0,syncedRevision:0};
export type SyncResult='synced'|'queued'|'conflict';

export async function syncProgress(
 store:SyncStore,
 remote:CloudProgress,
 validate:(snapshot:unknown)=>Snapshot,
 canReplace:()=>boolean,
):Promise<SyncResult>{
 const {snapshot,sync}=await store.cloudState();
 const revision=snapshot?.revision??0;
 const dirty=revision!==sync.syncedRevision;
 // Persist the exact request before sending it, including across tabs and page reloads.
 if(!sync.pending&&dirty&&snapshot){
  const next={...sync,pending:{operation:crypto.randomUUID(),snapshot}};
  if(!await store.saveCloudState(sync,next))return 'queued';
  return upload(store,remote,{...next,epoch:sync.epoch+1});
 }
 if(sync.pending)return upload(store,remote,sync);
 const latest=await remote.read();
 if(!latest)return sync.version===0?'synced':'conflict';
 if(latest.version===sync.version)return 'synced';
 if(latest.version<sync.version)return 'conflict';
 if(!canReplace())return 'queued';
 const replacement={...validate(latest.snapshot),revision:revision+1};
 const applied=await store.saveCloudState(sync,{epoch:sync.epoch,version:latest.version,syncedRevision:replacement.revision},
  {expectedRevision:revision,snapshot:replacement});
 return applied?'synced':'queued';
}

async function upload(store:SyncStore,remote:CloudProgress,sync:SyncState):Promise<SyncResult>{
 const pending=sync.pending!;
 const saved=await remote.save(sync.version,pending.operation,pending.snapshot);
 if(saved===null)return 'conflict';
 if(saved!==sync.version+1)throw Error('Invalid cloud revision');
 const acknowledged=await store.saveCloudState(sync,{epoch:sync.epoch,version:saved,syncedRevision:pending.snapshot.revision});
 if(!acknowledged)return 'queued';
 const current=await store.cloudState();
 return current.snapshot?.revision===pending.snapshot.revision?'synced':'queued';
}

export async function acceptCloudCopy(
 store:SyncStore,remote:CloudProgress,validate:(snapshot:unknown)=>Snapshot
):Promise<void>{
 const {snapshot,sync}=await store.cloudState();
 const latest=await remote.read();
 if(!latest||latest.version<sync.version)throw Error('Cloud copy unavailable');
 const revision=snapshot?.revision??0;
 const replacement={...validate(latest.snapshot),revision:revision+1};
 if(!await store.saveCloudState(sync,{epoch:sync.epoch,version:latest.version,syncedRevision:replacement.revision},
  {expectedRevision:revision,snapshot:replacement}))throw Error('This device changed while downloading. Try again.');
}
