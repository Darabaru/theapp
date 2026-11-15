import {useEffect,useMemo,useState} from 'react';
import {CalendarDays, ChartNoAxesColumnIncreasing, ChevronDown, ChevronRight, Clock3, Heart, Home, MapPin, Megaphone, Plus, QrCode, Settings2, ShieldCheck, Store, Ticket, Users, Wallet, Zap} from 'lucide-react';
import './donor-executive.css';

export type Profile={id:string;display_name:string;title_prefix:string|null;title_suffix:string|null;avatar_url:string|null;bio_summary:string|null;entity_type:string;electoral_level:string|null;company_name:string|null;dapil_name:string|null;show_party:boolean;is_profile_hidden:boolean};
export type Campaign={id:string;title:string;status:string;total_budget:number;target_voucher_quota:number;start_date:string;end_date:string};
export type Report={voucher_id:string;campaign_id:string;campaign_title:string;masked_citizen_name:string;distribution_point_name:string;kelurahan:string;voucher_status:string;claimed_at:string;redeemed_at:string|null;proof_photo_url:string|null;distance_to_point_meters:number|null;verified_by_duty_code:string|null;rating_emoticon:string|null};
export type Point={id:string;point_name:string;provinsi:string;kota_kabupaten:string;kecamatan:string;kelurahan:string;rw:string;latitude:number;longitude:number};
type Ledger={campaign_id:string;entry_type:string;amount:number};
type GeoFeature={properties:{name:string};geometry:{type:'Polygon'|'MultiPolygon';coordinates:number[][][]|number[][][][]}};
type GeoData={features:GeoFeature[]};

const number=(value:number)=>new Intl.NumberFormat('id-ID').format(value);
const money=(value:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(value);
const compactMoney=(value:number)=>value>=1_000_000_000?`Rp ${(value/1_000_000_000).toLocaleString('id-ID',{maximumFractionDigits:1})} M`:value>=1_000_000?`Rp ${(value/1_000_000).toLocaleString('id-ID',{maximumFractionDigits:1})} Jt`:money(value);
const monthLabel=(value:string)=>new Intl.DateTimeFormat('id-ID',{month:'short'}).format(new Date(`${value}-01T12:00:00`));
const go=(id:string)=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});
const normalize=(value:string)=>value.trim().toLocaleLowerCase('id-ID');

function useTangerangGeometry(){
  const [geo,setGeo]=useState<GeoData|null>(null);
  useEffect(()=>{let active=true;fetch('/assets/kota-tangerang-kecamatan.geojson').then(response=>{if(!response.ok)throw new Error('Peta tidak tersedia');return response.json() as Promise<GeoData>}).then(data=>{if(active)setGeo(data)}).catch(()=>{});return()=>{active=false}},[]);
  return geo;
}

function CoverageMap({points,rows}:{points:Point[];rows:Report[]}){
  const geo=useTangerangGeometry();
  const pointByName=new Map(points.map(point=>[point.point_name,point]));
  const counts=new Map<string,number>();
  rows.forEach(row=>{if(row.voucher_status!=='redeemed')return;const district=pointByName.get(row.distribution_point_name)?.kecamatan;if(district)counts.set(normalize(district),(counts.get(normalize(district))||0)+1)});
  const active=counts.size;
  const polygons=useMemo(()=>{
    if(!geo)return [];
    const rings=geo.features.flatMap(feature=>feature.geometry.type==='Polygon'?(feature.geometry.coordinates as number[][][]):(feature.geometry.coordinates as number[][][][]).flat());
    const all=rings.flat();const lng=all.map(point=>point[0]),lat=all.map(point=>point[1]);
    const minX=Math.min(...lng),maxX=Math.max(...lng),minY=Math.min(...lat),maxY=Math.max(...lat);
    const project=(point:number[])=>[(point[0]-minX)/(maxX-minX)*198+9,(maxY-point[1])/(maxY-minY)*138+7];
    return geo.features.map(feature=>{
      const featureRings=feature.geometry.type==='Polygon'?(feature.geometry.coordinates as number[][][]):(feature.geometry.coordinates as number[][][][]).flat();
      const path=featureRings.map(ring=>ring.map((point,index)=>`${index?'L':'M'}${project(point).map(value=>value.toFixed(1)).join(' ')}`).join(' ')+' Z').join(' ');
      return {name:feature.properties.name,path,count:counts.get(normalize(feature.properties.name))||0};
    });
  },[geo,rows,points]);
  return <div className="dx-map-wrap"><div className="dx-map-graphic">{polygons.length?<svg viewBox="0 0 216 154" role="img" aria-label={`Peta kecamatan Kota Tangerang, ${active} area dengan klaim`}>
    {polygons.map(polygon=><path key={polygon.name} d={polygon.path} fill={polygon.count?'#0757d9':'#a8c8ff'} stroke="#f8fbff" strokeWidth="1.3"><title>{polygon.name}: {polygon.count} klaim</title></path>)}
  </svg>:<MapPin aria-hidden="true" size={35}/>}</div><div className="dx-map-badge"><strong>{active}</strong><span>area aktif</span></div><small>Batas wilayah: <a href="https://kspservices.big.go.id/satupeta/rest/services/PUBLIK/BATAS_WILAYAH/MapServer/3" target="_blank" rel="noreferrer">BIG</a></small></div>;
}

function TrendChart({campaign,rows}:{campaign:Campaign|null;rows:Report[]}){
  const months=useMemo(()=>{
    if(!campaign)return [];
    const start=new Date(`${campaign.start_date}T12:00:00`),end=new Date(`${campaign.end_date}T12:00:00`);
    const result:string[]=[];let cursor=new Date(start.getFullYear(),start.getMonth(),1,12);
    while(cursor<=end&&result.length<18){result.push(`${cursor.getFullYear()}-${String(cursor.getMonth()+1).padStart(2,'0')}`);cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1,12)}
    return result;
  },[campaign]);
  if(!campaign||!months.length)return <p className="dx-empty-text">Grafik tersedia setelah kampanye dibuat.</p>;
  const actual=months.map(month=>rows.filter(row=>row.redeemed_at&&row.redeemed_at.slice(0,7)<=month).length);
  const target=months.map((_,index)=>Math.round(campaign.target_voucher_quota*(index+1)/months.length));
  const max=Math.max(...actual,...target,1),x=(index:number)=>30+index*(230/Math.max(months.length-1,1)),y=(value:number)=>128-value/max*99;
  const line=(values:number[])=>values.map((value,index)=>`${x(index)},${y(value)}`).join(' ');
  return <div className="dx-chart"><div className="dx-chart-key"><span><i/>Target</span><span><i/>Realisasi</span></div><svg viewBox="0 0 292 159" role="img" aria-label={`Target akhir ${number(campaign.target_voucher_quota)} voucher, realisasi ${number(actual.at(-1)||0)} voucher`}>
    {[0,.5,1].map(fraction=><g key={fraction}><line x1="30" x2="264" y1={y(max*fraction)} y2={y(max*fraction)} stroke="#d9e6fa" strokeDasharray="3 3"/><text x="0" y={y(max*fraction)+3} fill="#667db1" fontSize="9">{number(Math.round(max*fraction))}</text></g>)}
    <polyline points={line(target)} fill="none" stroke="#8eb9ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    <polyline points={line(actual)} fill="none" stroke="#0753ca" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    {target.map((value,index)=><circle key={`t${index}`} cx={x(index)} cy={y(value)} r="3.2" fill="#8eb9ff"/>)}
    {actual.map((value,index)=><circle key={`a${index}`} cx={x(index)} cy={y(value)} r="3.5" fill="#0753ca"/>)}
    {months.map((month,index)=><text key={month} x={x(index)} y="151" textAnchor="middle" fill="#4c69a2" fontSize="9">{monthLabel(month)}</text>)}
  </svg></div>;
}

export function DonorExecutiveDashboard({profile,campaigns,selected,setSelected,reports,points,ledger,proofUrls,creativeUrls,error,onPrivacy,onOpenStudio}:{profile:Profile|null;campaigns:Campaign[];selected:string;setSelected:(value:string)=>void;reports:Report[];points:Point[];ledger:Ledger[];proofUrls:Record<string,string>;creativeUrls:Record<string,string>;error:string;onPrivacy:(field:'show_party'|'is_profile_hidden',value:boolean)=>void;onOpenStudio:()=>void}){
  const campaign=campaigns.find(item=>item.id===selected)||null;
  const rows=useMemo(()=>reports.filter(item=>item.campaign_id===selected),[reports,selected]);
  const claimed=rows.length,redeemed=rows.filter(item=>item.voucher_status==='redeemed').length;
  const activePoints=new Set(rows.filter(item=>item.voucher_status==='redeemed').map(item=>item.distribution_point_name)).size;
  const rated=rows.filter(item=>item.rating_emoticon),positive=rated.filter(item=>['sangat_bermanfaat','cukup'].includes(item.rating_emoticon||'')).length;
  const satisfaction=rated.length?`${Math.round(positive/rated.length*100)}%`:'—';
  const spent=ledger.filter(item=>item.campaign_id===selected&&['wholesale_goods_spent','supervision_fee_darabaru'].includes(item.entry_type)).reduce((sum,item)=>sum+Number(item.amount),0);
  const budget=Number(campaign?.total_budget||0),percent=budget?Math.min(100,Math.round(spent/budget*100)):0;
  const proofs=rows.filter(row=>row.proof_photo_url);
  const anonymous=!!profile?.is_profile_hidden;
  const name=anonymous?'Donatur anonim':profile?[profile.title_prefix,profile.display_name,profile.title_suffix].filter(Boolean).join(' '):'Profil donatur';
  const level=profile?.electoral_level==='DPR_RI'?'DPR RI':profile?.electoral_level==='DPRD_PROV'?'DPRD Provinsi':profile?.electoral_level==='DPRD_KOTA'?'DPRD Kota':'';
  const role=profile?.entity_type==='dewan_caleg'?`Calon Dewan ${level}`:profile?.entity_type==='dewan_incumbent'?`Anggota Dewan ${level}`:profile?.entity_type==='corporate_csr'?'Perusahaan CSR':'Donatur DaraBaru';
  const place=profile?.entity_type==='corporate_csr'?profile.company_name:profile?.dapil_name;
  const leadCampaign=campaign||campaigns[0]||null;
  return <div className="donor-mobile dx" id="donor-top">
    <header className="dx-top"><div className="dx-status" aria-hidden="true"/><div className="dx-top-inner"><div className="dx-brand"><img src="/assets/symbol.png" width="60" height="46" alt=""/><span><strong>DaraBaru</strong><small>Bersama Untuk Warga</small></span></div><button className="dx-top-profile" onClick={()=>go('donor-profile')} aria-label="Lihat profil">{profile?.avatar_url&&!anonymous?<img src={profile.avatar_url} width="38" height="38" alt=""/>:<span>{name.slice(0,1)}</span>}<ChevronDown size={15} aria-hidden="true"/></button></div></header>
    <main className="dx-main">
      <section className="dx-hero" id="donor-profile"><div className="dx-hero-photo" aria-hidden="true"><img src="/assets/dewan-profile-example.png" width="1672" height="945" fetchPriority="high" alt=""/></div><div className="dx-hero-content"><span className="dx-role">★ &nbsp;{role}</span><div className="dx-identity">{profile?.avatar_url&&!anonymous?<img src={profile.avatar_url} width="88" height="100" alt="" fetchPriority="high"/>:<span className="dx-avatar-fallback" aria-hidden="true">{name.slice(0,1)}</span>}<div><h1>{name}</h1><p>{place||'Portal kampanye DaraBaru'}</p></div></div><p className="dx-motto">{profile?.bio_summary&&!anonymous?`“${profile.bio_summary}”`:'Pantau dampak bantuan untuk warga secara langsung.'}</p><button onClick={()=>go('donor-settings')}>Lihat Profil <ChevronRight size={16} aria-hidden="true"/></button></div></section>
      {error?<p className="donor-error" role="alert">{error}</p>:null}
      <div className="dx-picker"><label htmlFor="dx-campaign">Program yang dilaporkan</label><select id="dx-campaign" value={selected} onChange={event=>setSelected(event.target.value)}><option value="">Pilih kampanye</option>{campaigns.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></div>
      {!campaign?<div className="dx-empty"><strong>Belum ada kampanye</strong><p>Buat kampanye pertama agar laporan mulai terisi.</p><button onClick={onOpenStudio}>Buat kampanye</button></div>:null}
      <section className="dx-metrics" aria-label="Metrik program"><article><Users size={26} aria-hidden="true"/><strong>{number(claimed)}</strong><span>Konstituen<br/>Terjangkau</span></article><article><Ticket size={26} aria-hidden="true"/><strong>{number(redeemed)}</strong><span>Voucher<br/>Tersalurkan</span></article><article><Store size={26} aria-hidden="true"/><strong>{number(activePoints)}</strong><span>Pos Layanan<br/>Aktif</span></article><article><Heart size={27} fill="currentColor" aria-hidden="true"/><strong>{satisfaction}</strong><span>Kepuasan<br/>Warga</span></article></section>
      <div className="dx-grid dx-grid-performance"><section className="dx-panel" id="donor-performance"><div className="dx-panel-head"><ChartNoAxesColumnIncreasing size={21} aria-hidden="true"/><h2>Performa Program</h2><button onClick={()=>go('donor-activity')}>Lihat Detail <ChevronRight size={14} aria-hidden="true"/></button></div><TrendChart campaign={campaign} rows={rows}/></section><section className="dx-panel dx-budget"><div className="dx-panel-head"><Wallet size={21} aria-hidden="true"/><h2>Realisasi Anggaran</h2></div><div className="dx-ring" style={{background:`conic-gradient(#0758df ${percent}%,#cfe1ff 0)`}}><span>{percent}%</span></div><strong>{compactMoney(spent)}</strong><p>dari {compactMoney(budget)}</p><div className="dx-budget-track"><span style={{width:`${percent}%`}}/></div></section></div>
      <div className="dx-grid dx-grid-program"><section className="dx-panel" id="donor-programs"><div className="dx-panel-head"><span className="dx-star" aria-hidden="true">★</span><h2>Program Unggulan</h2><button onClick={onOpenStudio}>Lihat Semua <ChevronRight size={14} aria-hidden="true"/></button></div>{leadCampaign?<div className="dx-feature" style={creativeUrls[leadCampaign.id]?{backgroundImage:`linear-gradient(90deg,#072a70bb,#05358a66),url(${creativeUrls[leadCampaign.id]})`}:undefined}><div><strong>{leadCampaign.title}</strong><span><CalendarDays size={12} aria-hidden="true"/>{new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short'}).format(new Date(`${leadCampaign.start_date}T12:00:00`))}–{new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'}).format(new Date(`${leadCampaign.end_date}T12:00:00`))}</span><button onClick={onOpenStudio}>Kelola Program <ChevronRight size={13} aria-hidden="true"/></button></div></div>:<div className="dx-feature dx-feature-empty"><strong>Program pertama Anda</strong><button onClick={onOpenStudio}>Buat Kampanye <ChevronRight size={13} aria-hidden="true"/></button></div>}<div className="dx-dots" aria-hidden="true"><i/><i/><i/></div></section><section className="dx-panel dx-coverage"><div className="dx-panel-head"><MapPin size={21} fill="currentColor" aria-hidden="true"/><h2>Peta Cakupan Program</h2></div><CoverageMap points={points} rows={rows}/></section></div>
      <div className="dx-grid dx-grid-bottom"><section className="dx-panel" id="donor-activity"><div className="dx-panel-head"><Clock3 size={21} aria-hidden="true"/><h2>Aktivitas Terbaru</h2><button onClick={()=>go('donor-proof')}>Lihat Semua <ChevronRight size={14} aria-hidden="true"/></button></div>{rows.length?<div className="dx-activity">{rows.slice(0,3).map(row=><article key={row.voucher_id}><span><Megaphone size={16} aria-hidden="true"/></span><div><strong>{row.voucher_status==='redeemed'?'Voucher ditebus':'Voucher diklaim'}</strong><p>{row.masked_citizen_name} di {row.distribution_point_name}</p></div><time dateTime={row.redeemed_at||row.claimed_at}>{new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short'}).format(new Date(row.redeemed_at||row.claimed_at))}</time></article>)}</div>:<p className="dx-empty-text">Aktivitas klaim dan penebusan akan tampil di sini.</p>}</section><section className="dx-panel dx-quick"><div className="dx-panel-head"><Zap size={21} fill="currentColor" aria-hidden="true"/><h2>Aksi Cepat</h2></div><div className="dx-quick-grid"><button onClick={onOpenStudio}><QrCode size={21} aria-hidden="true"/>Kelola Program</button><button onClick={()=>go('donor-performance')}><ChartNoAxesColumnIncreasing size={21} aria-hidden="true"/>Lihat Laporan</button><button onClick={()=>go('donor-proof')}><Ticket size={21} aria-hidden="true"/>Bukti Voucher</button><button onClick={()=>go('donor-settings')}><Users size={21} aria-hidden="true"/>Atur Profil</button></div></section></div>
      <section className="dx-panel dx-proofs" id="donor-proof"><div className="dx-panel-head"><ShieldCheck size={21} aria-hidden="true"/><h2>Bukti Serah Terima</h2></div>{proofs.length?<div className="dx-proof-list">{proofs.map(row=><article key={row.voucher_id}><img src={proofUrls[row.proof_photo_url!]||undefined} width="88" height="68" alt={`Serah terima di ${row.distribution_point_name}`} loading="lazy"/><div><strong>{row.masked_citizen_name}</strong><p>{row.distribution_point_name}, {row.kelurahan}</p><small>GPS {row.distance_to_point_meters?.toFixed(1)??'—'} m · Petugas {row.verified_by_duty_code||'—'}</small></div></article>)}</div>:<p className="dx-empty-text">Foto geotag dari penebusan terverifikasi akan muncul di sini.</p>}</section>
      <section className="dx-panel dx-settings" id="donor-settings"><div className="dx-panel-head"><Settings2 size={20} aria-hidden="true"/><h2>Pengaturan Profil</h2></div><p>Atur identitas sponsor yang terlihat pada program warga.</p><div><button onClick={()=>onPrivacy('is_profile_hidden',!anonymous)} disabled={!profile} aria-pressed={anonymous}>{anonymous?'Tampilkan identitas':'Sembunyikan identitas'}</button><button onClick={()=>onPrivacy('show_party',!profile?.show_party)} disabled={!profile} aria-pressed={!profile?.show_party}>{profile?.show_party?'Sembunyikan partai':'Tampilkan partai'}</button></div></section>
    </main><nav className="dx-nav" aria-label="Navigasi donatur"><button onClick={()=>go('donor-top')}><Home size={22} fill="currentColor" aria-hidden="true"/>Beranda</button><button onClick={()=>go('donor-programs')}><CalendarDays size={22} aria-hidden="true"/>Program</button><button className="dx-nav-plus" onClick={onOpenStudio} aria-label="Buat kampanye"><Plus size={28} aria-hidden="true"/></button><button onClick={()=>go('donor-performance')}><ChartNoAxesColumnIncreasing size={22} aria-hidden="true"/>Laporan</button><button onClick={()=>go('donor-settings')}><Settings2 size={22} aria-hidden="true"/>Pengaturan</button></nav>
  </div>;
}
