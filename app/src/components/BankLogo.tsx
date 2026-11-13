import {useState} from 'react';

const bankLogos:Record<string,string> = {
  bjb: '/assets/banks/bjb.svg',
};

export function BankLogo({name}:{name:string}) {
  const [failed,setFailed]=useState('');
  const bank=name.toLowerCase().replace(/^bank\s+/, '').trim();
  const source=bankLogos[bank];
  return source && failed!==source
    ? <img className="bank-logo" src={source} alt={name} onError={()=>setFailed(source)}/>
    : <span className="bank-name">{name}</span>;
}
