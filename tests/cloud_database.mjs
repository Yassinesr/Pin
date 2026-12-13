// Exercise the committed SQL against a disposable PostgreSQL engine and a stub of Amplify auth.uid().
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth."user"(id text primary key);
 insert into auth."user" values ('alice'), ('bob');
 create function auth.uid() returns text language sql as $$select current_setting('test.user_id',true)$$;`);
 await db.exec(readFileSync('migrations/20261212090000_learner_progress.sql','utf8'));
 const read=async id=>(await db.query('select public.pin_read_progress($1) as r',[id])).rows[0].r;
 const save=async(id,version,no)=> (await db.query('select public.pin_save_progress($1,$2,$3,$4) as r',[id,version,'00000000-0000-4000-8000-00000000000'+no,JSON.stringify({schema:1,n:no})])).rows[0].r;
 await db.exec("set role authenticated;set test.user_id='alice'");
 assert.equal(await save('alice',0,1),1);
 assert.equal(await save('alice',0,1),1);
 assert.equal(await save('alice',0,2),null);
 assert.equal(await save('alice',1,2),2);
 assert.equal(await save('alice',1,3),null);
 assert.equal((await read('alice')).snapshot.n,2);
 await db.exec("set test.user_id='bob'");
 assert.equal(await read('alice'),null);
 await assert.rejects(save('alice',2,4));
 await assert.rejects(db.query('select * from public.learner_progress'));
 await db.exec('reset role;set role anon');await assert.rejects(read('alice'));
 await db.exec("reset role;delete from auth.\"user\" where id='alice'");
 assert.equal((await db.query('select count(*) from public.learner_progress')).rows[0].count,0);
 console.log('PostgreSQL identity isolation, retries, conflict detection and deletion passed');
}finally{await db.close()}
