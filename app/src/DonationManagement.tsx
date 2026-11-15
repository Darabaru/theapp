import {useCallback, useEffect, useState, type FormEvent} from 'react';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {dmsTotals as totals} from './dms-totals';
import './donation-management.css';

type Area = {code:string; name:string; kind:string};
type Kader = {user_id:string; display_name:string};
type Campaign = {id:string; program_id:string|null; title:string; donor_name:string; area_code:string; fulfillment_mode:'managed'|'self_handled'; package_name:string; quota:number; budget_amount:number; start_on:string; end_on:string; voucher_days:number; intake_note:string; created_at:string};
type Entry = {id:string; campaign_id:string; kind:string; quantity:number|null; location_name:string|null; party_name:string|null; reference_no:string|null; amount:number|null; attachment_path:string|null; note:string; created_at:string};
type Assignment = {id:string; campaign_id:string; kader_user_id:string; duty_code:string; location_name:string; duty_on:string; instructions:string; created_at:string};
type Section = 'control'|'program'|'procurement'|'distribution'|'disposition'|'report';

const sections: {id:Section; label:string}[] = [
  {id:'control',label:'Control Tower'}, {id:'program',label:'Program'},
  {id:'procurement',label:'Procurement & WMS'}, {id:'distribution',label:'Distribusi & Kader'},
  {id:'disposition',label:'Disposisi'}, {id:'report',label:'LPJ'}
];
const labels:Record<string,string> = {
  review_approved:'Kajian disetujui',review_returned:'Perbaikan diminta',funding_confirmed:'Dana dikonfirmasi',
  purchase_order:'PO diterbitkan',supplier_payment:'Pembayaran pemasok',goods_received:'Barang diterima gudang',dispatch:'Surat jalan digital',
  pos_received:'Barang diterima pos',handed_over:'Paket diserahkan',disposition:'Berita acara pengalihan',
  adjustment_in:'Penyesuaian masuk',adjustment_out:'Penyesuaian keluar',report_issued:'LPJ diterbitkan'
};
const countKinds = new Set(['purchase_order','goods_received','dispatch','pos_received','handed_over','disposition','adjustment_in','adjustment_out']);
const locationKinds = new Set(['dispatch','pos_received','handed_over','disposition']);
const evidenceKinds = new Set(['purchase_order','supplier_payment','goods_received','dispatch','pos_received','disposition']);
const money = (value:number) => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value);
const date = (value:string) => new Date(value.length === 10 ? value+'T00:00:00' : value).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const localDate = (offset=0) => {const d=new Date();d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const fail = (error:unknown) => error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error ? String((error as {message:unknown}).message) : 'Operasi gagal.';

export function DonationManagement({client,session,areas,kaders}:{client:SupabaseClient;session:Session;areas:Area[];kaders:Kader[]}) {
  const [campaigns,setCampaigns]=useState<Campaign[]>([]);
  const [entries,setEntries]=useState<Entry[]>([]);
  const [assignments,setAssignments]=useState<Assignment[]>([]);
  const [section,setSection]=useState<Section>('control');
  const [selected,setSelected]=useState('');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [kind,setKind]=useState('purchase_order');
  const [file,setFile]=useState<File|null>(null);
  const [isOwner]=useState(session.user.id==='d2760e21-8ddb-4478-9467-62754b7c63e8');

  const load=useCallback(async()=>{
    const [campaignResult,entryResult,assignmentResult]=await Promise.all([
      client.from('dms_campaigns').select('*').order('created_at',{ascending:false}),
      client.from('dms_entries').select('*').order('created_at',{ascending:false}),
      client.from('dms_kader_assignments').select('*').order('duty_on',{ascending:false})
    ]);
    if(campaignResult.error)throw campaignResult.error;
    if(entryResult.error)throw entryResult.error;
    if(assignmentResult.error)throw assignmentResult.error;
    setCampaigns((campaignResult.data||[]) as Campaign[]);
    setEntries((entryResult.data||[]) as Entry[]);
    setAssignments((assignmentResult.data||[]) as Assignment[]);
    setSelected(current=>current || campaignResult.data?.[0]?.id || '');
  },[client]);
  useEffect(()=>{let alive=true;void load().catch(cause=>{if(alive)setError(fail(cause))}).finally(()=>{if(alive)setLoading(false)});return()=>{alive=false}},[load]);

  const campaign=campaigns.find(c=>c.id===selected);
  const campaignEntries=entries.filter(e=>e.campaign_id===selected);
  const campaignAssignments=assignments.filter(a=>a.campaign_id===selected);
  const stock=campaign?totals(entries,campaign.id):null;
  const warehouse=stock?stock.received-stock.dispatched:0;
  const posBalance=stock?stock.atPos-stock.handed-stock.disposed:0;
  const inTransit=stock?stock.dispatched-stock.atPos:0;
  const hasApproval=campaignEntries.some(e=>e.kind==='review_approved');
  const hasFunding=campaignEntries.some(e=>e.kind==='funding_confirmed');
  const hasReport=campaignEntries.find(e=>e.kind==='report_issued');

  async function submitCampaign(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('');setNotice('');
    const element=event.currentTarget;
    const form=new FormData(element);
    try{
      const payload={title:String(form.get('title')||'').trim(),donor_name:String(form.get('donor_name')||'').trim(),area_code:String(form.get('area_code')||''),fulfillment_mode:String(form.get('fulfillment_mode')||''),package_name:String(form.get('package_name')||'').trim(),quota:Number(form.get('quota')),budget_amount:Number(form.get('budget_amount')||0),start_on:String(form.get('start_on')||''),end_on:String(form.get('end_on')||''),intake_note:String(form.get('intake_note')||'').trim(),created_by:session.user.id};
      const {data,error:insertError}=await client.from('dms_campaigns').insert(payload).select('id').single();
      if(insertError)throw insertError;
      await load();setSelected(data.id);setSection('program');setNotice('Berkas program dibuat. Pemeriksaan dan bukti lapangan dapat ditambahkan.');
      element.reset();
    }catch(cause){setError(fail(cause))}finally{setBusy(false)}
  }

  async function submitEntry(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!campaign)return;
    setBusy(true);setError('');setNotice('');
    const element=event.currentTarget;
    const form=new FormData(element);
    const entryKind=String(form.get('kind')||'');
    let path:string|null=null;
    try{
      if(evidenceKinds.has(entryKind) && !file)throw new Error('Unggah bukti untuk tindakan ini.');
      if(file){
        if(file.size>10*1024*1024)throw new Error('Ukuran bukti maksimal 10 MB.');
        if(!['application/pdf','image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Bukti harus PDF, JPG, PNG, atau WebP.');
        path=`${campaign.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`;
        const {error:uploadError}=await client.storage.from('dms-evidence').upload(path,file,{contentType:file.type});
        if(uploadError)throw uploadError;
      }
      const payload={campaign_id:campaign.id,kind:entryKind,quantity:countKinds.has(entryKind)?Number(form.get('quantity')):null,location_name:locationKinds.has(entryKind)?String(form.get('location_name')||'').trim():null,party_name:String(form.get('party_name')||'').trim()||null,reference_no:String(form.get('reference_no')||'').trim()||null,amount:['purchase_order','funding_confirmed','supplier_payment'].includes(entryKind)?Number(form.get('amount')||0):null,attachment_path:path,note:String(form.get('note')||'').trim(),actor_user_id:session.user.id};
      const {error:insertError}=await client.from('dms_entries').insert(payload);
      if(insertError)throw insertError;
      await load();setNotice(`${labels[entryKind]} tercatat dengan identitas petugas dan waktu.`);setFile(null);element.reset();
    }catch(cause){if(path)void client.storage.from('dms-evidence').remove([path]);setError(fail(cause))}finally{setBusy(false)}
  }

  async function submitAssignment(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!campaign)return;
    setBusy(true);setError('');setNotice('');const element=event.currentTarget;const form=new FormData(element);
    try{
      const {error:insertError}=await client.from('dms_kader_assignments').insert({campaign_id:campaign.id,kader_user_id:String(form.get('kader_user_id')||''),location_name:String(form.get('location_name')||'').trim(),duty_on:String(form.get('duty_on')||''),instructions:String(form.get('instructions')||'').trim(),assigned_by:session.user.id});
      if(insertError)throw insertError;
      await load();setNotice('Penugasan digital diterbitkan ke akun kader.');element.reset();
    }catch(cause){setError(fail(cause))}finally{setBusy(false)}
  }

  async function issueReport(){
    if(!campaign)return;
    setBusy(true);setError('');
    try{
      if(!hasReport){
        const number=`DB/LPJ/${new Date().getFullYear()}/${campaign.id.slice(0,8).toUpperCase()}`;
        const {error:insertError}=await client.from('dms_entries').insert({campaign_id:campaign.id,kind:'report_issued',reference_no:number,note:'LPJ diterbitkan dari transaksi operasional yang tercatat pada tanggal penerbitan.',actor_user_id:session.user.id});
        if(insertError)throw insertError;
        await load();
      }
      setSection('report');setTimeout(()=>window.print(),80);
    }catch(cause){setError(fail(cause))}finally{setBusy(false)}
  }

  async function openEvidence(path:string){
    const {data,error:linkError}=await client.storage.from('dms-evidence').createSignedUrl(path,60);
    if(linkError){setError(fail(linkError));return}
    window.open(data.signedUrl,'_blank','noopener,noreferrer');
  }

  return <div className="dms">
    <header className="dms-heading"><div><p>Donation Management System</p><h2>Operasi program & logistik</h2><span>Setiap keputusan tersambung ke bukti pengadaan, pergerakan paket, tugas kader, dan LPJ.</span></div><button type="button" onClick={()=>{setSection('program');setSelected('')}}>Buat berkas program</button></header>
    <nav className="dms-tabs" aria-label="Modul donasi">{sections.map(s=><button key={s.id} type="button" aria-current={section===s.id?'page':undefined} onClick={()=>setSection(s.id)}>{s.label}</button>)}</nav>
    {loading?<p className="dms-message">Memuat operasi donasi…</p>:null}
    {error?<p role="alert" className="dms-error">{error}</p>:null}
    {notice?<p role="status" className="dms-success">{notice}</p>:null}
    {!loading&&section==='control'?<div className="dms-control">
      <div className="dms-summary"><strong>{campaigns.length}</strong><span>berkas program</span><strong>{campaigns.filter(c=>!entries.some(e=>e.campaign_id===c.id&&e.kind==='review_approved')).length}</strong><span>menunggu kajian</span><strong>{campaigns.filter(c=>{const t=totals(entries,c.id);return t.dispatched>t.atPos}).length}</strong><span>pengiriman belum lengkap diterima</span></div>
      <h3>Perlu perhatian staf</h3>
      {campaigns.length===0?<p>Belum ada berkas donasi. Buat berkas pertama dari proposal donatur yang sudah diterima.</p>:<div className="dms-list">{campaigns.map(c=>{const rows=entries.filter(e=>e.campaign_id===c.id);const t=totals(entries,c.id);const issue=!rows.some(e=>e.kind==='review_approved')?'Periksa proposal':!rows.some(e=>e.kind==='funding_confirmed')&&c.fulfillment_mode==='managed'?'Konfirmasi dana':t.received<c.quota?'Penuhi stok':t.dispatched>t.atPos?'Konfirmasi penerimaan pos':t.atPos-t.handed-t.disposed>0?'Rekonsiliasi sisa pos':'Periksa LPJ';return <button key={c.id} type="button" onClick={()=>{setSelected(c.id);setSection('program')}}><strong>{c.title}</strong><span>{c.donor_name} · {date(c.start_on)}</span><em>{issue} →</em></button>})}</div>}
    </div>:null}
    {!loading&&section!=='control'?<>
      <div className="dms-select"><label>Program aktif <select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Berkas baru</option>{campaigns.map(c=><option key={c.id} value={c.id}>{c.title} · {c.donor_name}</option>)}</select></label>{campaign?<span>{campaign.fulfillment_mode==='managed'?'Dikelola DaraBaru':'Logistik mandiri'} · {campaign.quota} paket · mulai {date(campaign.start_on)}</span>:null}</div>
      {section==='program'&&!campaign?<form className="dms-form" onSubmit={e=>void submitCampaign(e)}><h3>Daftarkan proposal donatur</h3><p>Jadwal mulai minimal H+7. Berkas belum tayang sampai kajian dan kesiapan fisik selesai.</p><div className="dms-fields"><label>Nama program<input name="title" required minLength={4}/></label><label>Donatur/pengusul<input name="donor_name" required minLength={2}/></label><label>Wilayah<select name="area_code" required><option value="">Pilih wilayah</option>{areas.filter(a=>a.kind==='village').map(a=><option key={a.code} value={a.code}>{a.name}</option>)}</select></label><label>Jalur logistik<select name="fulfillment_mode"><option value="managed">Dikelola DaraBaru</option><option value="self_handled">Mandiri dengan supervisi</option></select></label><label>Isi paket<input name="package_name" required minLength={3}/></label><label>Jumlah paket<input name="quota" type="number" min="1" required/></label><label>Pagu dana (Rp)<input name="budget_amount" type="number" min="0" step="0.01" defaultValue="0"/></label><label>Mulai<input name="start_on" type="date" min={localDate(7)} required/></label><label>Berakhir<input name="end_on" type="date" min={localDate(7)} required/></label></div><label>Catatan proposal<textarea name="intake_note" rows={3}/></label><button disabled={busy}>Simpan berkas</button></form>:null}
      {campaign&&section==='program'?<div className="dms-panel"><h3>{campaign.title}</h3><p>{campaign.package_name} · {campaign.quota} paket · {date(campaign.start_on)}–{date(campaign.end_on)} · voucher {campaign.voucher_days} hari</p><p>Pengusul: {campaign.donor_name}. Wilayah: {areas.find(a=>a.code===campaign.area_code)?.name||campaign.area_code}.</p><p>{campaign.intake_note||'Belum ada catatan proposal.'}</p><div className="dms-flags"><span>{hasApproval?'Kajian disetujui':'Menunggu kajian'}</span><span>{hasFunding?'Dana dikonfirmasi':'Dana belum dikonfirmasi'}</span><span>{stock?.received||0}/{campaign.quota} paket diterima</span></div><h4>Linimasa bukti</h4><EntryList rows={campaignEntries} openEvidence={openEvidence}/></div>:null}
      {campaign&&section==='procurement'?<div className="dms-panel"><h3>Procurement & WMS</h3><div className="dms-balance"><div><span>Masuk gudang</span><strong>{stock?.received||0}</strong></div><div><span>Tersedia gudang</span><strong>{warehouse}</strong></div><div><span>Dikirim ke pos</span><strong>{stock?.dispatched||0}</strong></div></div><p>PO mencatat pesanan. Stok bertambah hanya setelah penerimaan fisik dan bukti diunggah.</p><EntryForm kind={kind} setKind={setKind} allowed={['review_approved','review_returned','funding_confirmed','purchase_order','supplier_payment','goods_received',...(isOwner?['adjustment_in','adjustment_out']:[])]} file={file} setFile={setFile} onSubmit={submitEntry} busy={busy}/><EntryList rows={campaignEntries.filter(e=>['purchase_order','supplier_payment','goods_received','funding_confirmed','adjustment_in','adjustment_out'].includes(e.kind))} openEvidence={openEvidence}/></div>:null}
      {campaign&&section==='distribution'?<div className="dms-panel"><h3>OMS, surat jalan & tugas kader</h3><div className="dms-balance"><div><span>Dalam perjalanan</span><strong>{inTransit}</strong></div><div><span>Stok di pos</span><strong>{posBalance}</strong></div><div><span>Diserahkan</span><strong>{stock?.handed||0}</strong></div></div><p>Surat jalan diterbitkan saat barang berangkat; petugas pos mengonfirmasi jumlah yang benar-benar diterima.</p><EntryForm kind={kind} setKind={setKind} allowed={['dispatch','pos_received','handed_over']} file={file} setFile={setFile} onSubmit={submitEntry} busy={busy}/><h4>Penugasan digital kader</h4><form className="dms-form dms-form-embedded" onSubmit={e=>void submitAssignment(e)}><div className="dms-fields"><label>Kader<select name="kader_user_id" required><option value="">Pilih kader</option>{kaders.map(k=><option key={k.user_id} value={k.user_id}>{k.display_name}</option>)}</select></label><label>Pos layanan<input name="location_name" required minLength={2}/></label><label>Tanggal tugas<input name="duty_on" type="date" required/></label></div><label>Instruksi tugas<textarea name="instructions" required minLength={3} rows={2}/></label><button disabled={busy}>Terbitkan tugas digital</button></form>{campaignAssignments.length?<div className="dms-list">{campaignAssignments.map(a=><div key={a.id}><strong>{a.duty_code}</strong><span>{kaders.find(k=>k.user_id===a.kader_user_id)?.display_name||'Kader'} · {a.location_name} · {date(a.duty_on)}</span><small>{a.instructions}</small></div>)}</div>:<p>Belum ada kader yang ditugaskan.</p>}<EntryList rows={campaignEntries.filter(e=>['dispatch','pos_received','handed_over'].includes(e.kind))} openEvidence={openEvidence}/></div>:null}
      {campaign&&section==='disposition'?<div className="dms-panel"><h3>Berita acara disposisi</h3><p>Hitung fisik sisa paket di pos. Pastikan paket yang masih menjadi hak warga atau menunggu pengantaran ulang tidak dimasukkan ke disposisi.</p><div className="dms-balance"><div><span>Sisa tercatat di pos</span><strong>{posBalance}</strong></div><div><span>Telah dialihkan</span><strong>{stock?.disposed||0}</strong></div></div><EntryForm kind={kind} setKind={setKind} allowed={['disposition']} file={file} setFile={setFile} onSubmit={submitEntry} busy={busy}/><EntryList rows={campaignEntries.filter(e=>e.kind==='disposition')} openEvidence={openEvidence}/></div>:null}
      {campaign&&section==='report'?<div className="dms-panel"><div className="dms-report-actions"><div><h3>LPJ resmi sponsor</h3><p>Ringkasan berasal dari catatan fisik. Identitas warga, NIK, data kesehatan, harga beli pemasok, dan nama kader tidak diekspor.</p></div><button type="button" disabled={busy} onClick={()=>void issueReport()}>{hasReport?'Cetak ulang / simpan PDF':'Terbitkan & simpan PDF'}</button></div><Report campaign={campaign} stock={stock!} assignments={campaignAssignments} entries={campaignEntries} number={hasReport?.reference_no||'PRATINJAU — BELUM TERBIT'}/></div>:null}
    </>:null}
  </div>;
}

function EntryForm({kind,setKind,allowed,file,setFile,onSubmit,busy}:{kind:string;setKind:(value:string)=>void;allowed:string[];file:File|null;setFile:(file:File|null)=>void;onSubmit:(event:FormEvent<HTMLFormElement>)=>Promise<void>;busy:boolean}){
  const active=allowed.includes(kind)?kind:allowed[0];
  return <form className="dms-form dms-form-embedded" onSubmit={e=>void onSubmit(e)}><div className="dms-fields"><label>Tindakan<select name="kind" value={active} onChange={e=>{setKind(e.target.value);setFile(null)}}>{allowed.map(value=><option key={value} value={value}>{labels[value]}</option>)}</select></label>{countKinds.has(active)?<label>Jumlah paket<input name="quantity" type="number" min="1" required/></label>:null}{locationKinds.has(active)?<label>Pos / lokasi<input name="location_name" required minLength={2}/></label>:null}{['purchase_order','supplier_payment','disposition','dispatch'].includes(active)?<label>{active==='purchase_order'||active==='supplier_payment'?'Pemasok':active==='disposition'?'Tujuan/penerima':'Pembawa/armada'}<input name="party_name" required={active!=='dispatch'&&active!=='supplier_payment'}/></label>:null}{['purchase_order','supplier_payment','dispatch','disposition'].includes(active)?<label>Nomor referensi<input name="reference_no" required={active!=='dispatch'}/></label>:null}{['purchase_order','supplier_payment','funding_confirmed'].includes(active)?<label>Nilai (Rp)<input name="amount" type="number" min="0" step="0.01" required/></label>:null}{evidenceKinds.has(active)?<label>Bukti PDF/foto<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" required onChange={e=>setFile(e.target.files?.[0]||null)}/></label>:null}</div><label>Catatan faktual<textarea name="note" minLength={3} maxLength={1000} required rows={2}/></label><button disabled={busy}>{busy?'Menyimpan…':`Catat ${labels[active].toLowerCase()}`}</button></form>;
}

function EntryList({rows,openEvidence}:{rows:Entry[];openEvidence:(path:string)=>Promise<void>}){
  if(!rows.length)return <p className="dms-empty">Belum ada catatan untuk bagian ini.</p>;
  return <div className="dms-events">{rows.map(e=><article key={e.id}><div><strong>{labels[e.kind]||e.kind}</strong><time>{date(e.created_at)}</time></div><p>{e.note}</p><small>{e.quantity?`${e.quantity} paket · `:''}{e.location_name?`${e.location_name} · `:''}{e.party_name?`${e.party_name} · `:''}{e.reference_no||''}</small>{e.attachment_path?<button type="button" onClick={()=>void openEvidence(e.attachment_path!)}>Buka bukti</button>:null}</article>)}</div>;
}

function Report({campaign,stock,assignments,entries,number}:{campaign:Campaign;stock:ReturnType<typeof totals>;assignments:Assignment[];entries:Entry[];number:string}){
  const locations=[...new Set(entries.map(e=>e.location_name).filter((value):value is string=>!!value))];
  const paid=entries.filter(e=>e.kind==='supplier_payment').reduce((sum,e)=>sum+(e.amount||0),0);
  return <section className="dms-report" aria-label="Pratinjau laporan resmi"><header><strong>DaraBaru</strong><span>Laporan Pertanggungjawaban Program</span><small>{number}</small></header><h2>{campaign.title}</h2><p>{campaign.package_name} · {date(campaign.start_on)}–{date(campaign.end_on)}</p><dl><div><dt>Pengusul</dt><dd>{campaign.donor_name}</dd></div><div><dt>Jumlah direncanakan</dt><dd>{campaign.quota} paket</dd></div><div><dt>Pagu program</dt><dd>{money(campaign.budget_amount)}</dd></div><div><dt>Pembayaran pemasok terbukti</dt><dd>{money(paid)}</dd></div><div><dt>Petugas lapangan</dt><dd>{assignments.length} penugasan berkode</dd></div></dl><h3>Realisasi fisik</h3><table><thead><tr><th>Uraian</th><th>Jumlah</th></tr></thead><tbody><tr><td>Diterima gudang</td><td>{stock.received}</td></tr><tr><td>Dikirim ke pos</td><td>{stock.dispatched}</td></tr><tr><td>Diterima pos</td><td>{stock.atPos}</td></tr><tr><td>Diserahkan kepada warga</td><td>{stock.handed}</td></tr><tr><td>Dialihkan melalui berita acara</td><td>{stock.disposed}</td></tr><tr><td>Sisa tercatat di pos</td><td>{stock.atPos-stock.handed-stock.disposed}</td></tr></tbody></table><h3>Rincian pos layanan</h3><table><thead><tr><th>Pos</th><th>Diterima</th><th>Diserahkan</th><th>Dialihkan</th><th>Sisa</th></tr></thead><tbody>{locations.map(location=>{const t=totals(entries,campaign.id,location);return <tr key={location}><td>{location}</td><td>{t.atPos}</td><td>{t.handed}</td><td>{t.disposed}</td><td>{t.atPos-t.handed-t.disposed}</td></tr>})}</tbody></table><p className="dms-report-foot">Sumber: catatan operasional DaraBaru yang tercatat hingga laporan dicetak. Selisih pengiriman dan sisa stok harus ditindaklanjuti dalam rekonsiliasi. Dokumen ini tidak memuat identitas penerima.</p></section>;
}

export function KaderDonationTasks({client,session}:{client:SupabaseClient;session:Session}){
  const [tasks,setTasks]=useState<Assignment[]>([]);
  useEffect(()=>{let active=true;void client.from('dms_kader_assignments').select('*').eq('kader_user_id',session.user.id).gte('duty_on',localDate(-7)).order('duty_on').then(({data})=>{if(active)setTasks((data||[]) as Assignment[])});return()=>{active=false}},[client,session.user.id]);
  if(!tasks.length)return null;
  return <section className="dms-kader-tasks"><h2>Penugasan donasi</h2>{tasks.map(task=><article key={task.id}><strong>{task.duty_code}</strong><span>{task.location_name} · {date(task.duty_on)}</span><p>{task.instructions}</p></article>)}</section>;
}


