import type {Snapshot} from '../learning-engine/session.js';
/** One local guest snapshot, with immutable event history and cursor in one atomic write. No sync. */
export class LocalStore {
 constructor(private db:IDBDatabase){}
 static open(name='pin-local-draft-v1'):Promise<LocalStore>{return new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>req.result.createObjectStore('guest');req.onsuccess=()=>{req.result.onversionchange=()=>req.result.close();resolve(new LocalStore(req.result));};req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other Pīn tabs and reopen.'));});}
 load():Promise<Snapshot|undefined>{return new Promise((resolve,reject)=>{const req=this.db.transaction('guest','readonly').objectStore('guest').get('snapshot');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 commit(expected:number,next:Snapshot):Promise<Snapshot>{return new Promise((resolve,reject)=>{const tx=this.db.transaction('guest','readwrite');const store=tx.objectStore('guest');const req=store.get('snapshot');let saved:Snapshot|undefined;let failure:Error|undefined;req.onsuccess=()=>{const prior=req.result as Snapshot|undefined;if((prior?.revision??0)!==expected||next.revision!==expected){failure=Error('Another tab changed this session. Reopen before continuing.');tx.abort();return;}saved={...next,revision:expected+1};store.put(saved,'snapshot');};tx.oncomplete=()=>resolve(saved!);tx.onabort=()=>reject(failure??tx.error??Error('Local save unavailable'));tx.onerror=()=>reject(tx.error);});}
 close(){this.db.close();}
}
