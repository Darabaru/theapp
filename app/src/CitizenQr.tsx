import {Camera, QrCode, ScanLine} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import type {ReactNode} from 'react';
import type {Html5Qrcode} from 'html5-qrcode';

function classify(value:string) {
  try {
    const url=new URL(value);
    if(url.origin==='https://kader.darabaru.online' && url.pathname==='/verifikasi' &&
      /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(url.searchParams.get('token')??''))
      return 'QR verifikasi pendaftaran. Tunjukkan QR ini kepada kader yang bertugas.';
  } catch { /* A printed promo code can be plain text. */ }
  if(/^DB1-P-[0-9A-HJKMNP-TV-Z]{20}$/.test(value))return 'Format QR promo dikenali. Penukaran promo belum tersedia.';
  return 'Kode ini belum dikenali sebagai QR DaraBaru.';
}

function ScanCamera() {
  const [attempt,retry]=useState(0);
  const [message,setMessage]=useState('');
  const [phase,setPhase]=useState<'starting'|'ready'|'result'|'error'>('starting');
  const host=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let closed=false;
    let scanner:Html5Qrcode|undefined;
    let handled=false;
    const node=document.createElement('div');
    node.id='reader-'+crypto.randomUUID();
    host.current?.append(node);
    async function stop(){
      if(scanner?.isScanning)await scanner.stop().catch(()=>{});
    }
    const start=(async()=>{
      try{
        const {Html5Qrcode}=await import('html5-qrcode');
        if(closed)return;
        scanner=new Html5Qrcode(node.id);
        await scanner.start({facingMode:'environment'},{fps:8},value=>{
          if(closed||handled)return;
          handled=true;setMessage(classify(value));setPhase('result');void stop();
        },()=>{});
        if(!closed && !handled)setPhase('ready');
      }catch{
        if(!closed){setMessage('Kamera belum bisa digunakan. Periksa izin kamera di browser, lalu coba lagi.');setPhase('error')}
      }
    })();
    return ()=>{closed=true;void start.finally(async()=>{await stop();node.remove()})};
  },[attempt]);
  const ended=phase==='error'||phase==='result';
  return <section className="qr-reader-panel">
    <div className="qr-viewfinder" hidden={ended}>
      <div ref={host} className="qr-video-host"/>
      <div className="qr-frame" aria-hidden="true"><i/><i/><i/><i/></div>
    </div>
    <div className="qr-feedback" role="status">
      {ended && <span className="qr-state-icon"><ScanLine size={25}/></span>}
      <h2>{phase==='starting'?'Membuka kamera…':phase==='ready'?'Arahkan kamera ke kode QR':phase==='error'?'Kamera belum tersedia':'Hasil pemindaian'}</h2>
      {message && <p>{message}</p>}
    </div>
    {ended && <button className="secondary-button" onClick={()=>{setMessage('');setPhase('starting');retry(n=>n+1)}}><Camera size={17}/>Pindai lagi</button>}
  </section>;
}

export function CitizenQr({children}:{children:ReactNode}){
  const [scan,setScan]=useState(true);
  return <section className="warga-records citizen-qr-page"><h1 tabIndex={-1}>QR warga</h1>
    <div className="form-library-tabs qr-mode-switch" role="group" aria-label="Mode QR"><button aria-pressed={scan} onClick={()=>setScan(true)}><ScanLine size={17}/>Pindai</button>
    <button aria-pressed={!scan} onClick={()=>setScan(false)}><QrCode size={17}/>QR saya</button></div>
    <div className="qr-workarea">{scan?<ScanCamera/>:children}</div>
  </section>;
}
