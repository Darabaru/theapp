import {useEffect, useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';

type IdentityOption = {category:string;code:string;label:string};
export function useIdentityOptions(client:SupabaseClient|null) {
  const [options,setOptions]=useState<IdentityOption[]>([]);
  useEffect(()=>{
    let active=true;
    if(client) void client.from('identity_options').select('category,code,label').order('position')
      .then(({data})=>{if(active && data)setOptions(data)});
    return ()=>{active=false};
  },[client]);
  return options;
}
