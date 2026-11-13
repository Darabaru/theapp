import {useEffect,useState,type FormEvent} from 'react';
type Rpc=<T>(name:string,params?:Record<string,unknown>)=>Promise<T>;
type Options={fields:{code:string;name:string}[];members:{id:string;name:string;unit:string;field:string|null}[]};
export function KaderFieldEditor({rpc,onSaved}:{rpc:Rpc;onSaved:()=>void}){
  const [options,setOptions]=useState<Options>({fields:[],members:[]});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{let active=true;rpc<Options>('kader_classification_options').then(o=>active&&setOptions(o)).catch(()=>active&&setMessage('Daftar anggota gagal dimuat.'));return ()=>{active=false}},[rpc]);
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const form=event.currentTarget;const d=new FormData(form);
    setBusy(true);
    try{
      await rpc('record_posyandu_field',{p_member:d.get('member'),p_field:d.get('field'),p_start:d.get('start'),p_reference:d.get('reference')});
      setOptions(await rpc<Options>('kader_classification_options'));form.reset();setMessage('Bidang layanan tersimpan.');onSaved();
    }catch{setMessage('Gagal menyimpan. Periksa tanggal penetapan dan rujukan dokumen.')}
    finally{setBusy(false)}
  }
  return <details className="settings-section"><summary>Penetapan bidang layanan</summary><div className="settings-content">{options.members.length?<form onSubmit={save}>
    <label>Anggota<select name="member" required defaultValue=""><option value="">Pilih anggota</option>{options.members.map(m=><option key={m.id} value={m.id}>{m.unit} · {m.name} · {m.field??'Belum dikonfirmasi'}</option>)}</select></label>
    <label>Bidang<select name="field" required defaultValue=""><option value="">Pilih bidang</option>{options.fields.map(f=><option value={f.code} key={f.code}>{f.name}</option>)}</select></label>
    <label>Berlaku mulai<input name="start" type="date" required/></label><label>Rujukan SK atau daftar penugasan<input name="reference" required maxLength={200}/></label>
    <button disabled={busy} className="primary-button">Simpan penetapan</button>
  </form>:<p>Belum ada anggota aktif dalam unit yang Anda kelola.</p>}{message&&<p role="status">{message}</p>}</div></details>;
}
export function DashboardMandate({rpc,areas}:{rpc:Rpc;areas:{code:string;name:string}[]}){
  const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const d=new FormData(event.currentTarget);setBusy(true);
    try{await rpc('set_kader_dashboard_scope',{p_email:d.get('email'),p_area:d.get('area'),p_enable:d.get('action')==='grant'});setMessage('Hak melihat rekap diperbarui.')}
    catch{setMessage('Periksa akun terverifikasi, wilayah, dan akses admin.')}finally{setBusy(false)}
  }
  return <details className="settings-section"><summary>Akses rekap wilayah</summary><form className="settings-content" onSubmit={submit}>
    <label>Email pengawas<input required type="email" name="email"/></label><label>Wilayah<select required name="area">{areas.map(a=><option key={a.code} value={a.code}>{a.name}</option>)}</select></label>
    <label>Tindakan<select name="action"><option value="grant">Beri akses rekap</option><option value="revoke">Cabut akses rekap</option></select></label>
    <button disabled={busy} className="secondary-button">Simpan</button>{message&&<p role="status">{message}</p>}</form></details>;
}
