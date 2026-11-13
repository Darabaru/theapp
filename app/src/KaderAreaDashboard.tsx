import {KaderFieldEditor} from './KaderFieldEditor';
import {useEffect,useState} from 'react';

type Row={level:string;area:string;unit_count:number;active_members:number;unique_accounts:number;unlinked:number;field_unconfirmed:number};
export function KaderAreaDashboard({load}:{load:<T>(name:string,params?:Record<string,unknown>)=>Promise<T>}){
  const [rows,setRows]=useState<Row[]>([]);
  const [level,setLevel]=useState('Kelurahan');
  const [status,setStatus]=useState('Memuat rekap…');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let mounted=true;
    load<Row[]>('kader_area_summary').then(data=>{
      if(mounted){setRows(data);setStatus(data.length?'':'Belum ada unit dalam cakupan akses Anda.')}
    }).catch(()=>mounted&&setStatus('Rekap gagal dimuat. Muat ulang halaman.'));
    return ()=>{mounted=false};
  },[load,revision]);
  return <section className="surface form-panel"><h2>Rekap kader Posyandu</h2>
    <label>Tingkat wilayah<select value={level} onChange={e=>setLevel(e.target.value)}>
      {['RW','Kelurahan','Kecamatan','Kota'].map(item=><option key={item}>{item}</option>)}
    </select></label>
    {status&&<p role="status">{status}</p>}
    {rows.filter(row=>row.level===level).map(row=><article key={row.area}>
      <strong>{row.area}</strong><p>{row.unit_count} unit · {row.active_members} keanggotaan aktif · {row.unique_accounts} akun unik</p>
      <small>{row.unlinked} anggota belum terhubung ke akun · {row.field_unconfirmed} bidang belum dikonfirmasi</small>
    </article>)}
    <KaderFieldEditor rpc={load} onSaved={()=>setRevision(v=>v+1)}/>
  </section>;
}

