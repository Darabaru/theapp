export type DmsMovement = {campaign_id:string; kind:string; quantity:number|null; location_name:string|null};

export function dmsTotals(entries:DmsMovement[], campaignId:string, location?:string) {
  const rows=entries.filter(e=>e.campaign_id===campaignId && (!location || e.location_name===location));
  const sum=(kind:string)=>rows.filter(e=>e.kind===kind).reduce((n,e)=>n+(e.quantity||0),0);
  return {received:sum('goods_received')+sum('adjustment_in'), dispatched:sum('dispatch')+sum('adjustment_out'), atPos:sum('pos_received'), handed:sum('handed_over'), disposed:sum('disposition')};
}
