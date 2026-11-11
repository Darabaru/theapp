import {type ReactNode} from 'react';
import {ArrowRight, ShieldCheck} from 'lucide-react';
import './kader-layout.css';

export function KaderBanner({title,description,children}:{title:string;description:string;children?:ReactNode}) {
  return <section className="kader-banner">
    <div><span className="kader-banner-label">DaraBaru · Kader</span><h2>{title}</h2><p>{description}</p>{children}</div>
    <img src="/assets/community-clean.png" alt="" />
  </section>;
}
export function AccountIntro() {
  return <section className="account-intro"><span><ShieldCheck size={27}/></span><div><h2>Keamanan akun</h2><p>Kelola akses dan perlindungan akun Anda.</p></div></section>;
}
export function SettingsSection({title,description,children}:{title:string;description:string;children:ReactNode}) {
  return <details className="settings-section"><summary><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={18}/></summary><div className="settings-content">{children}</div></details>;
}
