import {useEffect,useRef,useState,type ReactNode} from 'react';

type Unit={id:string;name:string;can_manage:boolean};
type Setting={template_id:string;enabled:boolean};
type Props<T extends {id:string;title:string}>={
  templates:T[];
  rpc:<R>(name:string,params?:Record<string,unknown>)=>Promise<R>;
  catalogLayout?:boolean;
  hideControls?:boolean;
  children?:(templates:T[],unit:Unit|null,controls?:ReactNode)=>ReactNode;
};

export function UnitForms<T extends {id:string;title:string}>({templates,rpc,children,catalogLayout,hideControls}:Props<T>){
  const [units,setUnits]=useState<Unit[]>([]);
  const [selected,select]=useState('');
  const [ready,setReady]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    let active=true;
    rpc<Unit[]>('my_form_units').then(rows=>{
      if(!active)return;
      setUnits(rows);
      select(rows[0]?.id??'');
      setReady(true);
    }).catch(()=>active&&setError('Daftar Posyandu gagal dimuat. Muat ulang halaman.'));
    return ()=>{active=false};
  },[rpc]);

  if(error) return <p role="status">{error}</p>;

  if(!ready && units.length === 0) {
    return <p role="status">Memuat Posyandu…</p>;
  }

  const unit = units.find(u => u.id === selected) ?? units[0];
  if (!unit) {
    return <p role="status">Akun Anda belum terhubung ke Posyandu.</p>;
  }

  const selector = (
    <label className="unit-selector">
      Posyandu{' '}
      <select
        value={unit.id}
        onChange={e=>{
          select(e.target.value);
        }}
      >
        {units.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
    </label>
  );

  return (
    <UnitCatalog
      selector={selector}
      catalogLayout={catalogLayout}
      hideControls={hideControls}
      key={unit.id}
      unit={unit}
      templates={templates}
      rpc={rpc}
    >
      {children}
    </UnitCatalog>
  );
}

function UnitCatalog<T extends {id:string;title:string}>({
  unit,
  templates,
  rpc,
  children,
  catalogLayout,
  hideControls,
  selector
}:Props<T>&{unit:Unit;selector:ReactNode}){
  const [rows,setRows]=useState<Setting[]|null>(null);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [inputAllowed,setInputAllowed]=useState(false);
  const [admin,setAdmin]=useState(false);
  const [email,setEmail]=useState('');
  const [notice,setNotice]=useState('');

  useEffect(()=>{
    let active=true;
    Promise.all([
      rpc<Setting[]>('unit_form_catalog',{p_unit:unit.id}),
      rpc<boolean>('my_form_input',{p_unit:unit.id}),
      rpc<boolean>('form_admin')
    ]).then(([forms,allowed,isAdmin])=>{
      if(active){
        setInputAllowed(allowed);
        setAdmin(isAdmin);
        setRows(forms);
      }
    }).catch(()=>active&&setError('Pengaturan gagal dimuat. Muat ulang halaman.'));
    return ()=>{active=false};
  },[unit.id,rpc]);

  async function toggle(row:Setting){
    setSaving(true);setError('');
    try{
      await rpc('set_unit_form',{p_unit:unit.id,p_template:row.template_id,p_enabled:!row.enabled});
      setRows(current=>current?.map(s=>s.template_id===row.template_id?{...s,enabled:!s.enabled}:s)??null);
    }catch{setError('Perubahan belum tersimpan. Silakan coba lagi.')}
    finally{setSaving(false)}
  }

  async function mandate(value:boolean){
    setSaving(true);setError('');setNotice('');
    try{
      await rpc('set_form_mandate',{p_unit:unit.id,p_email:email,p_enabled:value});
      setEmail('');setNotice(value?'Mandat diberikan untuk unit ini.':'Mandat dicabut untuk unit ini.');
    }catch{setError('Periksa alamat email dan hak akses admin.')}
    finally{setSaving(false)}
  }

  const enabled=new Set((rows || []).filter(s=>s.enabled).map(s=>s.template_id));

  const controls = hideControls ? null : <>
    {error && <p role="alert">{error}</p>}
    {unit.can_manage&&<details className="settings-section"><summary>Atur formulir Posyandu</summary><div className="settings-content"><p>Formulir yang dibuka dapat diisi semua kader aktif di Posyandu ini.</p>{(rows || []).map(s=><label key={s.template_id} style={{display:'flex',gap:10,padding:8}}><input type="checkbox" role="switch" checked={s.enabled} disabled={saving} onChange={()=>void toggle(s)}/>{templates.find(t=>t.id===s.template_id)?.title??s.template_id}</label>)}</div></details>}
    {admin&&<details className="settings-section"><summary>Mandat petugas kelurahan</summary><div className="settings-content"><label>Email petugas<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <button disabled={saving||!email.trim()} onClick={()=>void mandate(true)}>Beri mandat di unit ini</button>
      <button disabled={saving||!email.trim()} onClick={()=>void mandate(false)}>Cabut mandat</button></div></details>}
    {notice&&<p role="status">{notice}</p>}
  </>;

  const options = <UnitOptions>{selector}{controls}</UnitOptions>;
  const allowedTemplates = inputAllowed ? templates.filter(t=>enabled.has(t.id)) : [];

  // Standalone mode (Admin page): render selector and settings controls directly
  if (!children) {
    if (!rows && !error) return null;
    return (
      <div className="unit-forms-standalone" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', margin: '1rem 0' }}>
        {selector}
        {controls}
      </div>
    );
  }

  // Children mode (Catalog / Form Fill): NEVER render raw controls above children.
  // Pass modal options into children only when catalogLayout is requested.
  return <>
    {children(allowedTemplates, unit, catalogLayout ? options : undefined)}
  </>;
}

function UnitOptions({children}:{children:ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="unit-options-trigger" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>Opsi Posyandu</button>
    <dialog ref={dialog} className="unit-options-sheet" aria-labelledby="unit-options-title" onClick={event=>{
      if(event.target===dialog.current) {
        const bounds=dialog.current.getBoundingClientRect();
        if(event.clientX<bounds.left || event.clientX>bounds.right || event.clientY<bounds.top || event.clientY>bounds.bottom) dialog.current.close();
      }
    }}>
      <header><h2 id="unit-options-title">Opsi Posyandu</h2><button type="button" onClick={()=>dialog.current?.close()}>Tutup</button></header>
      <div className="unit-options-body">{children}</div>
    </dialog>
  </>;
}
