import type {Snapshot} from '../learning-engine/session.js';
import {initialSync,type SyncState} from './cloud-sync.js';
/** Local snapshots keep practice usable offline. Cloud receipts share their transaction boundary. */
export class LocalStore {
 constructor(private db:IDBDatabase){}
 static open(name='pin-local-draft-v2'):Promise<LocalStore>{return new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>req.result.createObjectStore('guest');req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(new LocalStore(req.result));};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other Pīn tabs and reopen.'));});}
 load():Promise<Snapshot|undefined>{return new Promise((resolve,reject)=>{const req=this.db.transaction('guest','readonly').objectStore('guest').get('snapshot');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 commit(expected:number,next:Snapshot):Promise<Snapshot>{return new Promise((resolve,reject)=>{const tx=this.db.transaction('guest','readwrite');const store=tx.objectStore('guest');const req=store.get('snapshot');let saved:Snapshot|undefined;let failure:Error|undefined;req.onsuccess=()=>{const prior=req.result as Snapshot|undefined;if((prior?.revision??0)!==expected||next.revision!==expected){failure=Error('Another tab changed this session. Reopen before continuing.');tx.abort();return;}saved={...next,revision:expected+1};store.put(saved,'snapshot');};tx.oncomplete=()=>resolve(saved!);tx.onabort=()=>reject(failure??tx.error??Error('Local save unavailable'));tx.onerror=()=>reject(tx.error);});}
 cloudState():Promise<{snapshot?:Snapshot;sync:SyncState}>{
  return new Promise((resolve,reject)=>{
   const tx=this.db.transaction('guest','readonly');
   const store=tx.objectStore('guest');
   const snapshot=store.get('snapshot'), sync=store.get('cloud');
   tx.oncomplete=()=>resolve({snapshot:snapshot.result,sync:sync.result??initialSync});
   tx.onabort=()=>reject(tx.error??Error('Local read unavailable'));
  });
 }
 saveCloudState(expected:SyncState,next:SyncState,replacement?:{expectedRevision:number;snapshot:Snapshot}):Promise<boolean>{
  return new Promise((resolve,reject)=>{
   const tx=this.db.transaction('guest','readwrite');
   const store=tx.objectStore('guest');
   const current=store.get('cloud'), snapshot=store.get('snapshot');
   let saved=false;
   snapshot.onsuccess=()=>{
    if((current.result??initialSync).epoch!==expected.epoch)return;
    if(replacement){
     if((snapshot.result?.revision??0)!==replacement.expectedRevision)return;
     store.put(replacement.snapshot,'snapshot');
    }
    store.put({...next,epoch:expected.epoch+1},'cloud');
    saved=true;
   };
   tx.oncomplete=()=>resolve(saved);
   tx.onabort=()=>reject(tx.error??Error('Local save unavailable'));
  });
 }
 close(){this.db.close();}
}
