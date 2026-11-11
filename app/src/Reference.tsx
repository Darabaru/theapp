import {useState,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import './reference.css';

function Art({box,label}:{box:[number,number,number,number];label:string}){
  const [x,y,w,h]=box;
  return <div role="img" aria-label={label} style={{aspectRatio:w+'/'+h,backgroundImage:"url('/assets/sistem-desain.png')",backgroundSize:1211/w*100+'% '+1299/h*100+'%',backgroundPosition:x/(1211-w)*100+'% '+(1299===h?0:y/(1299-h)*100)+'%'}}/>;
}
function Panel({title,children}:{title:string;children:ReactNode}){
  return <section className="ref-panel"><h2>{title}</h2>{children}</section>;
}
function Rows({items}:{items:string[][]}){
  return <ul className="ref-rows">{items.map(([name,value])=><li key={name}><strong>{name}</strong><span>{value}</span></li>)}</ul>;
}
function Examples(){
  const [notice,setNotice]=useState('Data berhasil disimpan');
  const [query,setQuery]=useState('');
  const [period,setPeriod]=useState('Minggu');
  const [day,setDay]=useState('2025-11-12');
  const [range,setRange]=useState('7 Hari');
  const [menu,setMenu]=useState('Dashboard');
  const [regions,setRegions]=useState(['Jakarta Pusat']);
  const [dialog,setDialog]=useState('');
  const [zoom,setZoom]=useState(1);
  const [person,setPerson]=useState('Andi Pratama, S.E.');
  const programs=['Sembako Murah','Beasiswa Pelajar','Pelatihan UMKM'];
  return <>
    <div className="ref-middle"><Panel title="Komponen Dasar"><div className="ref-pair"><div><h3>Button</h3>{['Primary Button','Secondary Button','Outline Button','← Text Button'].map((b,i)=><button key={b} className={'variant v'+i} onClick={()=>setDialog(b)}>{b}</button>)}<h3>Input & Field</h3><input aria-label="Cari program" placeholder="⌕ Cari program…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Pilih wilayah"><option>Pilih Wilayah</option>{['Jakarta Pusat','Jakarta Selatan','Jakarta Barat'].map(x=><option key={x}>{x}</option>)}</select><input aria-label="Pilih tanggal" type="date" value={day} onChange={e=>setDay(e.target.value)}/><h3>Switch & Toggle</h3><label><input type="checkbox" role="switch" defaultChecked/> Aktifkan Notifikasi</label><label><input type="checkbox" role="switch"/> Pengingat</label></div>
    <div><h3>Card & Container</h3><article><Art box={[205,720,186,68]} label="Sayuran segar"/><b>Sembako Murah</b><small>Periode 1 – 30 Nov 2025</small><small>Kuota 75%</small><progress value="75" max="100"/></article><article><Art box={[205,877,184,57]} label="Program Pendidikan · Beasiswa untuk Pelajar"/></article><h3>Badge & Status</h3><div className="ref-badges">{['Aktif','Draft','Selesai','Revisi','Pending','Ditolak'].map((s,i)=><span key={s} className={'s'+i}>● {s}</span>)}</div></div></div></Panel>
    <Panel title="Chart & Data Visualisasi"><div className="ref-tabs">{['Minggu','Bulan','Tahun'].map(p=><button key={p} aria-pressed={period===p} onClick={()=>setPeriod(p)}>{p}</button>)}</div><Art box={[420,740,202,127]} label={'Grafik garis contoh · '+period}/><Art box={[624,711,126,148]} label="Realisasi 68% dari target"/><Art box={[418,874,332,143]} label="Grafik batang dan legenda program"/></Panel>
    <Panel title="Tabel & List"><table><thead><tr>{['No','Program','Status','Aksi'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{programs.map((p,i)=>p.toLowerCase().includes(query.toLowerCase())&&<tr key={p}><td>{i+1}</td><td>{p}</td><td>{i===1?'Draft':'Aktif'}</td><td><button aria-label={'Detail '+p} onClick={()=>setDialog(p)}>•••</button></td></tr>)}</tbody></table><h3>Riwayat Transaksi</h3><Rows items={['001','002'].map(x=>['#TRX-20251112-'+x,'Berhasil'])}/></Panel>
    <Panel title="Modal & Dialog">{notice&&<article role="status">{notice}<button aria-label="Tutup pemberitahuan" onClick={()=>setNotice('')}>×</button></article>}<article><b>Konfirmasi Tindakan</b><p>Apakah Anda yakin ingin menyetujui program ini?</p><button onClick={()=>setNotice('Tindakan dibatalkan')}>Batal</button> <button onClick={()=>setNotice('Program disetujui')}>Ya, Setujui</button></article><article><b>Pilih Wilayah</b>{['Jakarta Pusat','Jakarta Selatan','Jakarta Barat'].map(x=><label key={x}><input type="checkbox" checked={regions.includes(x)} onChange={e=>setRegions(e.target.checked?[...regions,x]:regions.filter(r=>r!==x))}/>{x}</label>)}<button className="variant v0" onClick={()=>setNotice('Wilayah tersimpan · '+regions.length)}>Simpan</button></article></Panel></div>
    <div className="ref-bottom"><Panel title="Navigasi & Menu"><nav>{['Dashboard','Program','Anggaran','Merchant','Masyarakat','Laporan','Pengaturan'].map(x=><button key={x} aria-pressed={menu===x} onClick={()=>setMenu(x)}>{x}</button>)}</nav></Panel>
    <Panel title="Kalender & Date Picker"><div className="ref-pair"><div><input type="month" aria-label="Bulan kalender" value={day.slice(0,7)} onChange={e=>e.target.value&&setDay(e.target.value+'-01')}/><div className="ref-days">{Array.from({length:new Date(Number(day.slice(0,4)),Number(day.slice(5,7)),0).getDate()},(_,i)=>i+1).map(d=><button key={d} aria-pressed={Number(day.slice(8))===d} onClick={()=>setDay(day.slice(0,8)+String(d).padStart(2,'0'))}>{d}</button>)}</div></div><div><input aria-label="Tanggal pilihan" type="date" value={day} onChange={e=>e.target.value&&setDay(e.target.value)}/>{['7 Hari','30 Hari','90 Hari','Custom'].map(x=><button key={x} aria-pressed={range===x} onClick={()=>setRange(x)}>{x}</button>)}</div></div></Panel>
    <Panel title="Peta & Lokasi"><div className="ref-map"><div style={{transform:'scale('+zoom+')'}}><Art box={[581,1077,207,175]} label="Kel. Melati Jaya · 92% cakupan"/></div></div><button aria-label="Perbesar" onClick={()=>setZoom(Math.min(2,zoom+.25))}>＋</button><button aria-label="Perkecil" onClick={()=>setZoom(Math.max(1,zoom-.25))}>−</button></Panel>
    <Panel title="Notifikasi & Alert"><Rows items={[['Anggaran program melebihi batas','Segera review'],['Program Sembako selesai','di 3 kelurahan'],['Laporan berhasil diunduh','PDF · 2.5 MB']]}/></Panel>
    <Panel title="Avatar & Profile"><Art box={[1074,1080,83,89]} label="Potret profil contoh"/><b>{person}</b><small>Calon Anggota DPR RI</small><button onClick={()=>setDialog('Edit Profil')}>Edit Profil</button></Panel></div>
    {dialog&&<dialog open aria-label={dialog}><h2>{dialog}</h2>{dialog==='Edit Profil'&&<input aria-label="Nama profil" value={person} onChange={e=>setPerson(e.target.value)}/>}<button autoFocus onClick={()=>setDialog('')}>Tutup</button></dialog>}
  </>;
}
type Tile = [string,number,number,number,number];
const warga:Tile[]=[
  ['Beranda warga',29,191,190,132],['Voucher Sembako Gratis',39,321,172,75],
  ['Layanan warga',37,400,176,58],['Program & Informasi',36,463,180,119],['Navigasi warga',30,582,194,42],
  ['Layanan Terdekat',231,195,168,187],['Layanan Darurat',239,391,160,56],['Pengumuman',234,459,166,112]
];
const merchant:Tile[]=[
  ['Beranda merchant',430,192,191,59],['Toko Makmur Jaya',435,249,182,34],['Saldo Merchant',442,285,173,79],
  ['Transaksi, voucher, laporan dan pengaturan',438,374,180,55],['Penjualan Hari Ini',437,434,182,73],
  ['Pesanan Terbaru',438,512,181,111],['Program Mitra',637,195,153,186],['Bantuan & Panduan',639,387,152,124],['Pertumbuhan mitra',640,518,151,100]
];
const dewan:Tile[]=[
  ['Profil calon dewan',820,189,365,105],['Indikator program',820,297,365,96],['Performa Program',821,400,365,142],
  ['Peta Cakupan Program',821,549,196,133],['Aktivitas Terbaru',1023,549,163,133]
];
function Screen({title,frame,tiles}:{title:string;frame:[number,number,number,number];tiles:Tile[]}){
  const [detail,setDetail]=useState<Tile|null>(null);
  const [x,y,w,h]=frame;
  return <section aria-label={title} className="ref-screen" style={{aspectRatio:w+'/'+h}}>
    <Art box={[x,y,w,72]} label={title}/>
    {tiles.map(tile=>{
      const [label,left,top,width,height]=tile;
      return <button className="ref-tile" key={label} aria-label={label} style={{left:(left-x)/w*100+'%',top:(top-y)/h*100+'%',width:width/w*100+'%'}} onClick={()=>setDetail(tile)}><Art box={[left,top,width,height]} label={label}/></button>
    })}
    {detail&&<dialog open aria-label={detail[0]}><h2>{detail[0]}</h2><Art box={[detail[1],detail[2],detail[3],detail[4]]} label={detail[0]}/>{title==='Aplikasi Warga'&&<Link to="/warga">Buka ruang warga</Link>}<button autoFocus onClick={()=>setDetail(null)}>Tutup</button></dialog>}
  </section>
}
export default function Reference(){
  return <main className="reference"><h1 className="sr-only">Sistem Desain DaraBaru</h1><Art box={[0,0,1211,116]} label="DaraBaru · Bersama Untuk Warga"/><div className="ref-screens"><Screen title="Aplikasi Warga" frame={[15,116,390,532]} tiles={warga}/><Screen title="Aplikasi Merchant" frame={[408,116,396,532]} tiles={merchant}/><Screen title="Dashboard Calon Dewan" frame={[810,116,385,568]} tiles={dewan}/></div><Examples/><footer><Link to="/warga">Ruang warga</Link> · <Link to="/kader">Ruang kader</Link> · <Link to="/darabaru">Tim DaraBaru</Link></footer></main>
}
