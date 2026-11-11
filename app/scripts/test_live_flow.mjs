import {createClient} from '@supabase/supabase-js';
import {createHmac, randomBytes, randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';

function readEnv(path){return Object.fromEntries(readFileSync(path,'utf8').split(/\r?\n/).filter(x=>/^[A-Z_]+=/.test(x)).map(x=>{const i=x.indexOf('=');return [x.slice(0,i),x.slice(i+1)]}))}
const env=readEnv('../.env');const pub=readEnv('.env.local');
const base=pub.VITE_SUPABASE_URL;const key=pub.VITE_SUPABASE_PUBLISHABLE_KEY;
const service=createClient(base,env.SUPABASE_SECRET_KEY,{auth:{persistSession:false}});
const makeClient=()=>createClient(base,key,{auth:{persistSession:false,autoRefreshToken:false}});
const created=[];let caseId;
async function query(sql){const response=await fetch(`https://api.supabase.com/v1/projects/${env.SUPABASE_PROJECT_REF}/database/query`,{method:'POST',headers:{Authorization:`Bearer ${env.SUPABASE_ACCESS_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({query:sql,read_only:false})});if(!response.ok)throw Error(`SQL ${response.status}`);return response.json()}
function otp(secret){const clean=secret.toUpperCase().replace(/[^A-Z2-7]/g,'');let bits='';for(const c of clean)bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');const bytes=[];for(let i=0;i+8<=bits.length;i+=8)bytes.push(parseInt(bits.slice(i,i+8),2));const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const hash=createHmac('sha1',Buffer.from(bytes)).update(counter).digest();const offset=hash[hash.length-1]&15;return ((hash.readUInt32BE(offset)&0x7fffffff)%1000000).toString().padStart(6,'0')}
async function call(client,name,args={}){const {data,error}=await client.rpc(name,args);if(error)throw Error(`${name}: ${error.code??error.message}`);return data}
async function mfa(client){const {data,error}=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'DaraBaru automated flow test'});if(error)throw error;const verified=await client.auth.mfa.challengeAndVerify({factorId:data.id,code:otp(data.totp.secret)});if(verified.error)throw verified.error}
try{
  const suffix=randomUUID().slice(0,8);const password=randomBytes(24).toString('base64url');
  for(const role of ['admin','citizen','kader']){const email=`test-${role}-${suffix}@example.invalid`;const {data,error}=await service.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:`Uji ${role}`,registration_intent:role==='kader'?'kader':'warga'}});if(error)throw error;created.push({role,id:data.user.id,email})}
  const admin=makeClient(),citizen=makeClient(),kader=makeClient();
  for(const [client,role] of [[admin,'admin'],[citizen,'citizen'],[kader,'kader']]){const email=created.find(x=>x.role===role).email;const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error}
  const adminId=created.find(x=>x.role==='admin').id;
  await query(`insert into public.account_roles(user_id,role_code) values ('${adminId}','admin')`);
  const notice=(await call(citizen,'active_privacy_notice'))[0];
  caseId=await call(citizen,'submit_registration',{p_full_name:'Uji Alur DaraBaru',p_person_type:'adult',p_guardian_name:null,p_contact_phone:'+6280000000000',p_visit_address:'Alamat uji otomatis, Cipondoh Indah',p_area_code:'cipondoh-indah',p_notice_version:notice.version});
  const aal1=await call(admin,'list_registrations');if(aal1.some(x=>x.id===caseId))throw Error('AAL1 exposed case');
  await mfa(admin);await mfa(kader);
  const visible=await call(admin,'list_registrations');if(!visible.some(x=>x.id===caseId))throw Error('Admin could not see case');
  const candidates=await call(admin,'list_account_candidates');if(!candidates.some(x=>x.user_id===created.find(y=>y.role==='kader').id&&x.intent==='kader'&&!x.is_kader))throw Error('Kader candidate not listed');
  await call(admin,'review_registration',{p_registration_id:caseId,p_status:'needs_correction',p_note:'Periksa kembali alamat kunjungan'});
  await call(citizen,'correct_registration',{p_registration_id:caseId,p_full_name:'Uji Alur DaraBaru',p_person_type:'adult',p_guardian_name:null,p_contact_phone:'+6280000000000',p_visit_address:'Alamat uji otomatis diperbaiki, Cipondoh Indah',p_area_code:'cipondoh-indah',p_notice_version:notice.version});
  await call(admin,'grant_kader_by_email',{p_email:created.find(x=>x.role==='kader').email});
  const task=await call(admin,'assign_kader_task',{p_registration_id:caseId,p_kader_user_id:created.find(x=>x.role==='kader').id,p_kind:'visit',p_due_on:new Date().toISOString().slice(0,10)});
  const tasks=await call(kader,'list_kader_tasks');if(!tasks.some(x=>x.id===task))throw Error('Kader could not see task');
  if(tasks.find(x=>x.id===task)?.full_name!==null||tasks.find(x=>x.id===task)?.contact_phone!==null)throw Error('Kader saw PII before QR');
  const qr=await call(citizen,'issue_case_qr',{p_registration_id:caseId});
  const preview=await call(kader,'preview_case_qr',{p_token:qr});if(preview[0]?.task_id!==task)throw Error('QR preview failed');
  const photo=readFileSync('public/assets/jakarta.jpg').toString('base64');
  const photoId=await call(kader,'upload_identity_photo',{p_task_id:task,p_mime_type:'image/jpeg',p_photo_base64:photo});
  await call(kader,'confirm_case_identity',{p_token:qr,p_photo_id:photoId,p_full_name:'Uji Alur DaraBaru',p_guardian_name:null,p_contact_phone:'+6280000000000',p_visit_address:'Alamat uji otomatis diperbaiki, Cipondoh Indah',p_photo_consent:true,p_ktp_checked:true});
  if((await call(kader,'preview_case_qr',{p_token:qr})).length!==0)throw Error('QR reused');
  if((await call(admin,'list_case_edits',{p_registration_id:caseId})).length!==1)throw Error('Edit history unavailable');
  if((await call(admin,'get_identity_photo',{p_registration_id:caseId})).length!==1)throw Error('Photo unavailable');
  await call(admin,'review_registration',{p_registration_id:caseId,p_status:'verified',p_note:'Alur uji berhasil diverifikasi'});
  const status=await call(citizen,'list_registrations');if(status.find(x=>x.id===caseId)?.status!=='verified')throw Error('Citizen status did not update');
  const retention=await query(`select retention_due_at is not null as scheduled from public.registration_cases where id='${caseId}'`);if(retention[0]?.scheduled!==true)throw Error('Retention not scheduled');
  await query(`update public.registration_cases set retention_due_at=now()-interval '1 minute' where id='${caseId}'`);
  const purged=await query('select private.purge_due_registrations() as count');if(purged[0]?.count!==1)throw Error('Due case was not purged');
  const remains=await query(`select (select count(*) from public.registration_cases where id='${caseId}') as cases, (select count(*) from public.identity_photos where id='${photoId}') as photos`);
  if(remains[0]?.cases!==0||remains[0]?.photos!==0)throw Error('Retention left case or photo');
  console.log('PASS: registration, correction, staff MFA, QR, photo, edit log, review, automatic purge');
}finally{
  if(created.length){const ids=created.map(x=>`'${x.id}'`).join(',');await query(`delete from public.audit_events where actor_user_id in (${ids}) or (object_type='account' and object_id in (${ids})); update public.registration_cases set identity_photo_id=null where owner_user_id in (${ids}); delete from public.field_reports where task_id in (select t.id from public.kader_tasks t join public.registration_cases r on r.id=t.registration_id where r.owner_user_id in (${ids})); delete from public.kader_tasks where registration_id in (select id from public.registration_cases where owner_user_id in (${ids})); delete from public.registration_cases where owner_user_id in (${ids}); delete from public.account_roles where user_id in (${ids});`);for(const item of created){const {error}=await service.auth.admin.deleteUser(item.id);if(error)console.error('Cleanup account failed',item.role,error.code)}}
}
