import {createClient} from '@aws-amplifygen3/backend-client-js';
import type {CloudProgress,CloudRecord} from '../../packages/local-storage/cloud-sync.js';

declare const PIN_AMPLIFY:{url:string; key:string;coach?:string}|null;
const configuration=typeof PIN_AMPLIFY==='undefined'?null:PIN_AMPLIFY;

export const amplifyOrigin=configuration?new URL(configuration.url).origin:'';

export const backend=configuration?createClient(configuration.url,configuration.key,{
 auth:{authMode:'token'},
 global:{fetch:(input,init)=>fetch(input,{
  ...init,signal:init?.signal?AbortSignal.any([init.signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)
 })}
}):null;

export interface LearnerAccount {id:string; email:string}

export function progressFor(account:string):CloudProgress{
 if(!backend)throw Error('Cloud sync is unavailable');
 const client=backend;
 return {
  async read(){
   const {data,error}=await client.rpc('pin_read_progress',{account});
   if(error)throw error;
   if(data===null)return null;
   const record=data as CloudRecord;
   if(!Number.isSafeInteger(record.version)||record.version<1)throw Error('Invalid cloud revision');
   return record;
  },
  async save(baseVersion,operation,snapshot){
   const {data,error}=await client.rpc('pin_save_progress',{account,base_version:baseVersion,operation,progress:snapshot});
   if(error)throw error;
   if(data!==null&&(!Number.isSafeInteger(data)||data<1))throw Error('Invalid cloud revision');
   return data as number|null;
  }
 };
}

export const cloudCoach=configuration?.coach&&backend?async(id:number,n:number,history:import('../../packages/learning-engine/dialogue.js').Exchange[],signal:AbortSignal)=>{
 const {data}=await backend.auth.getSession();
 const token=data?.session?.access_token;
 if(!token)throw Error('Sign in again');
 const response=await fetch(configuration.coach!,{method:'POST',redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id,n,history}),signal:AbortSignal.any([signal,AbortSignal.timeout(9000)])});
 if(!response.ok)throw Error('Coach unavailable');
 const result=await response.json();
 if(typeof result?.reply!=='string'||!/[一-龥]/.test(result.reply)||result.reply.length>180||typeof result.tip!=='string'||result.tip.length>240||typeof result.resolved!=='boolean')throw Error('Invalid response');
 return result as {reply:string;tip:string;resolved:boolean};
}:undefined;
