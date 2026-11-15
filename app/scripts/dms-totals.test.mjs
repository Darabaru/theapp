import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dmsTotals} from '../src/dms-totals.ts';

test('DMS totals separate warehouse, transit, and each pos',()=>{
  const events=[
    {campaign_id:'a',kind:'goods_received',quantity:20,location_name:null},
    {campaign_id:'a',kind:'purchase_order',quantity:30,location_name:null},
    {campaign_id:'a',kind:'dispatch',quantity:8,location_name:'Pos A'},
    {campaign_id:'a',kind:'pos_received',quantity:7,location_name:'Pos A'},
    {campaign_id:'a',kind:'handed_over',quantity:5,location_name:'Pos A'},
    {campaign_id:'a',kind:'disposition',quantity:1,location_name:'Pos A'},
    {campaign_id:'b',kind:'goods_received',quantity:99,location_name:null}
  ];
  assert.deepEqual(dmsTotals(events,'a'),{received:20,dispatched:8,atPos:7,handed:5,disposed:1});
  assert.deepEqual(dmsTotals(events,'a','Pos A'),{received:0,dispatched:8,atPos:7,handed:5,disposed:1});
  assert.equal(dmsTotals(events,'a').atPos-dmsTotals(events,'a').handed-dmsTotals(events,'a').disposed,1);
});
