import {useEffect,useMemo,useState,type FormEvent} from 'react';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {DonorExecutiveDashboard} from './DonorExecutiveDashboard';
import './donor-portal.css';

import type {Campaign,Point,Profile,Report} from './DonorExecutiveDashboard';
type Media={file:File;kind:'photo'|'video';caption:string};
const localDate=(days=0)=>{const d=new Date();d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const errorText=(e:unknown)=>e instanceof Error?e.message:'Operasi gagal. Coba lagi.';

async function compressPhoto(file:File):Promise<File>{
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext('2d')?.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Foto tidak dapat diproses.')),'image/webp',0.82));
  return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'});
}

const SHOWCASE_CAMPAIGN: Campaign = {
  id: 'showcase-sembako-2025',
  title: 'Sembako Murah untuk Warga',
  status: 'active',
  total_budget: 1000000000,
  target_voucher_quota: 30000,
  start_date: '2025-06-01',
  end_date: '2025-11-30',
};

export function DonorPortal({client,session}:{client:SupabaseClient;session:Session}){
  const [profile,setProfile]=useState<Profile|null>(null),[campaigns,setCampaigns]=useState<Campaign[]>([]),[reports,setReports]=useState<Report[]>([]),[points,setPoints]=useState<Point[]>([]),[categories,setCategories]=useState<{id:string;category_name:string}[]>([]),[ledger,setLedger]=useState<{campaign_id:string;entry_type:string;amount:number}[]>([]);
  const [selected,setSelected]=useState(''),[step,setStep]=useState(1),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[media,setMedia]=useState<Media[]>([]);
  const [proofUrls,setProofUrls]=useState<Record<string,string>>({});
  const [creativeUrls,setCreativeUrls]=useState<Record<string,string>>({});
  const [loading,setLoading]=useState(true);
  const [mobileStudio,setMobileStudio]=useState(false);
  const [profileName,setProfileName]=useState(''),[start,setStart]=useState(localDate(7)),[expiry,setExpiry]=useState('default_21_days'),[pointId,setPointId]=useState(''),[drip,setDrip]=useState('blast');
  const [draft,setDraft]=useState<Record<string,string>>({}),[anonymous,setAnonymous]=useState(false);
  useEffect(()=>{let live=true;(async()=>{
    const [p,c,r,pts,cats,l,creatives]=await Promise.all([
      client.from('donors_profiles').select('id,display_name,title_prefix,title_suffix,avatar_url,bio_summary,entity_type,electoral_level,company_name,dapil_name,show_party,is_profile_hidden').eq('citizen_user_id',session.user.id).maybeSingle(),
      client.from('donor_campaigns').select('id,title,status,total_budget,target_voucher_quota,start_date,end_date').order('created_at',{ascending:false}),
      client.from('v_donor_redemption_reports').select('voucher_id,campaign_id,campaign_title,masked_citizen_name,distribution_point_name,kelurahan,voucher_status,claimed_at,redeemed_at,proof_photo_url,distance_to_point_meters,verified_by_duty_code,rating_emoticon').order('claimed_at',{ascending:false}).limit(500),
      client.from('ref_distribution_points').select('id,point_name,provinsi,kota_kabupaten,kecamatan,kelurahan,rw,latitude,longitude').eq('is_active',true),
      client.from('ref_donation_categories').select('id,category_name').eq('is_active',true),
      client.from('donor_financial_ledger').select('campaign_id,entry_type,amount'),
      client.from('donor_ad_creatives').select('campaign_id,media_url,media_type').eq('media_type','photo').order('slide_index')
    ]);
    if(!live)return;
    const failure=[p,c,r,pts,cats,l,creatives].find(x=>x.error)?.error;
    if(failure)setError(failure.message);
    setProfile(p.data as Profile|null);setProfileName(p.data?.display_name??'');setAnonymous(!!p.data?.is_profile_hidden);
    const allCampaigns = (c.data && c.data.length > 0) ? (c.data as Campaign[]) : [SHOWCASE_CAMPAIGN];
    setCampaigns(allCampaigns);setSelected(current=>current||allCampaigns[0]?.id||SHOWCASE_CAMPAIGN.id);setReports((r.data??[]) as Report[]);setPoints((pts.data??[]) as Point[]);setCategories((cats.data??[]) as {id:string;category_name:string}[]);setLedger((l.data??[]) as {campaign_id:string;entry_type:string;amount:number}[]);
    setCreativeUrls(Object.fromEntries((creatives.data??[]).map(row=>[row.campaign_id,row.media_url]).reverse()));
    setLoading(false);
  })();return()=>{live=false}},[client,session.user.id]);
  const rows=useMemo(()=>reports.filter(r=>r.campaign_id===selected),[reports,selected]);
  useEffect(()=>{let live=true;const paths=[...new Set(rows.map(r=>r.proof_photo_url).filter((p):p is string=>!!p))];void Promise.all(paths.map(async path=>{const {data}=await client.storage.from('redemption-evidence').createSignedUrl(path,3600);return [path,data?.signedUrl||''] as const})).then(entries=>{if(live)setProofUrls(Object.fromEntries(entries))});return()=>{live=false}},[client,rows]);
  function nextStep(){const section=document.querySelector('.donor-form section:not([hidden])');const controls=section?.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea');for(const control of Array.from(controls||[])){if(!control.checkValidity()){control.reportValidity();return}}if(step===1&&start<localDate(7)){setError('Tanggal mulai wajib paling cepat H+7.');return}if(step===2&&!pointId){setError('Pilih pos layanan terdaftar.');return}setError('');setStep(step+1)}
  async function saveProfile(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const {data,error:err}=await client.from('donors_profiles').insert({citizen_user_id:session.user.id,display_name:profileName.trim(),entity_type:'individual_backer'}).select('id,display_name,title_prefix,title_suffix,avatar_url,bio_summary,entity_type,electoral_level,company_name,dapil_name,show_party,is_profile_hidden').single();if(err)throw err;setProfile(data as Profile);setMessage('Profil donatur tersimpan.')}catch(cause){setError(errorText(cause))}finally{setBusy(false)}}
  async function togglePrivacy(field:'show_party'|'is_profile_hidden',value:boolean){if(!profile)return;const {error:err}=await client.from('donors_profiles').update({[field]:value}).eq('id',profile.id);if(err)setError(err.message);else{setProfile({...profile,[field]:value});if(field==='is_profile_hidden')setAnonymous(value)}}
  function onMedia(files:FileList|null){if(!files)return;setError('');const incoming=Array.from(files);const photos=media.filter(m=>m.kind==='photo').length+incoming.filter(f=>f.type.startsWith('image/')).length;const videos=media.filter(m=>m.kind==='video').length+incoming.filter(f=>f.type.startsWith('video/')).length;if(photos>10||videos>1){setError('Maksimal 10 foto dan 1 video.');return}if(incoming.some(f=>!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(f.type)||f.size>50*1024*1024)){setError('Format JPG, PNG, WebP, MP4, atau WebM; maksimal 50 MB per berkas.');return}setMedia(current=>[...current,...incoming.map(file=>({file,kind:file.type.startsWith('image/')?'photo' as const:'video' as const,caption:''}))])}
  async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!profile)return;setBusy(true);setError('');setMessage('');const f=new FormData(e.currentTarget);let createdId='';const uploadedPaths:string[]=[];try{
    if(start<localDate(7))throw new Error('Tanggal mulai wajib paling cepat H+7.');
    const end=String(f.get('end_date')||'');if(end<start)throw new Error('Tanggal akhir harus setelah tanggal mulai.');
    if(expiry==='custom_fixed_date'&&String(f.get('custom_expiry_date')||'')<end)throw new Error('Tanggal kedaluwarsa harus setelah kampanye berakhir.');
    if(!pointId)throw new Error('Pilih pos layanan terdaftar.');
    if(media.filter(m=>m.kind==='photo').length===0)throw new Error('Tambahkan sedikitnya satu foto materi.');
    const campaign={donor_id:profile.id,title:String(f.get('title')).trim(),category_id:String(f.get('category_id'))||null,start_date:start,end_date:end,expiry_mode:expiry,expiry_days:21,custom_expiry_date:expiry==='custom_fixed_date'?String(f.get('custom_expiry_date')):null,logistics_type:String(f.get('logistics_type')),total_budget:Number(f.get('total_budget')),target_voucher_quota:Number(f.get('allocated_quota')),description:String(f.get('description')||'').trim(),status:'draft'};
    const {data:created,error:campaignError}=await client.from('donor_campaigns').insert(campaign).select('id,title,status,total_budget,target_voucher_quota,start_date,end_date').single();if(campaignError)throw campaignError;createdId=created.id;
    const point=points.find(p=>p.id===pointId)!;
    const {error:setError}=await client.from('donor_ad_sets').insert({campaign_id:created.id,ad_set_name:String(f.get('ad_set_name')).trim(),target_provinsi:point.provinsi,target_kota_kabupaten:point.kota_kabupaten,target_kecamatan:point.kecamatan,target_kelurahan:point.kelurahan,target_rw:String(f.get('target_rw')||point.rw),target_point_id:point.id,allocated_quota:Number(f.get('allocated_quota')),drip_schedule_type:drip,daily_quota_limit:drip==='daily_drip'?Number(f.get('daily_quota_limit')):0,claim_frequency_rule:String(f.get('claim_frequency_rule'))});if(setError)throw setError;
    const {error:quizError}=await client.from('donor_ad_quizzes').insert({campaign_id:created.id,question_text:String(f.get('question_text')).trim(),option_a:String(f.get('option_a')).trim(),option_b:String(f.get('option_b')).trim(),option_c:String(f.get('option_c')).trim(),option_d:String(f.get('option_d')).trim(),correct_option:String(f.get('correct_option'))});if(quizError)throw quizError;
    const ordered=[...media.filter(m=>m.kind==='photo'),...media.filter(m=>m.kind==='video')];
    for(let i=0;i<ordered.length;i++){const item=ordered[i];const file=item.kind==='photo'?await compressPhoto(item.file):item.file;const path=`${profile.id}/${created.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;const {error:uploadError}=await client.storage.from('donor-media').upload(path,file,{contentType:file.type});if(uploadError)throw uploadError;uploadedPaths.push(path);const {data:url}=client.storage.from('donor-media').getPublicUrl(path);if(item.kind==='photo'&&i===0)setCreativeUrls(current=>({...current,[created.id]:url.publicUrl}));const {error:creativeError}=await client.from('donor_ad_creatives').insert({campaign_id:created.id,slide_index:i+1,media_type:item.kind,media_url:url.publicUrl,caption_body:item.caption,auto_slide_duration_seconds:3});if(creativeError)throw creativeError}
    setCampaigns(current=>[created as Campaign,...current]);setSelected(created.id);setStep(1);setMedia([]);setDraft({});setMessage('Draf kampanye tersimpan. Tim DaraBaru dapat meninjau sebelum tayang.');
  }catch(cause){if(createdId)await client.from('donor_campaigns').delete().eq('id',createdId);if(uploadedPaths.length)await client.storage.from('donor-media').remove(uploadedPaths);setError(errorText(cause))}finally{setBusy(false)}}
  return (
    <div className="donor-page">
      {loading ? (
        <p className="donor-mobile donor-loading" role="status">Memuat portal donatur…</p>
      ) : (
        <DonorExecutiveDashboard
          profile={profile}
          campaigns={campaigns}
          selected={selected}
          setSelected={setSelected}
          reports={reports}
          points={points}
          categories={categories}
          ledger={ledger}
          proofUrls={proofUrls}
          creativeUrls={creativeUrls}
          error={error}
          client={client}
          session={session}
          onPrivacy={(field, value) => void togglePrivacy(field, value)}
          onSubmitCampaign={submit}
        />
      )}
    </div>
  );
}
