import {test} from 'node:test';import assert from 'node:assert/strict';import {quote,interval,overlaps,slots,defaults,roundCount} from './core.mjs';
const p=(players,location='local',game='regular')=>({players,location,game});
test('thresholds',()=>{for(const [n,r,price] of [[2,2,10000],[9,2,10000],[10,3,15000],[15,3,15000],[16,3,18000],[20,3,18000],[21,4,22000],[39,4,26000],[40,4,30000],[50,4,30000],[51,4,35000],[60,4,35000]]){const q=quote(p(n));assert.equal(q.rounds,r);assert.equal(q.total,price);assert.equal(q.duration,r*30);assert.equal(q.deposit,price/2)}});
test('custom and travel',()=>{assert.equal(quote(p(40,'sochi','custom')).total,38000);assert.equal(quote(p(40,'sochi','custom')).deposit,19000);assert.equal(quote(p(2,'adler')).buffer,90)});test('invalid player count',()=>{for(let n of [1,61,3.5,NaN])assert.throws(()=>quote(p(n)))});test('buffer conflict with multiple events',()=>{const q=quote(p(9)),a=interval('2027-01-01','12:00',q);assert.equal(overlaps(a,interval('2027-01-01','14:00',q)),false);assert.equal(overlaps(a,interval('2027-01-01','13:30',q)),true);assert.equal(overlaps(a,interval('2027-01-01','14:00',quote(p(9,'adler')))),true);const s=slots('2027-01-01',q,defaults,[a],0);assert.ok(s.includes('14:00'));assert.ok(!s.includes('13:30'))});test('date validation',()=>assert.throws(()=>interval('2027-02-31','12:00',quote(p(5)))));

test('legacy branding fields no longer affect price or deposit',()=>{const settings={...defaults,brandFee:90000};for(const n of [2,16,60])for(const location of ['local','adler','sochi'])for(const game of ['regular','custom']){const base=quote(p(n,location,game),settings),legacy=quote({...p(n,location,game),brand:true},settings);assert.equal(base.total,legacy.total);assert.equal(base.deposit,legacy.deposit)}assert.equal(quote({...p(16),brand:true}).total,18000)});

test('seasonal boundaries, travel and custom fees, deposit',()=>{
 const cases=[['2026-12-19',0],['2026-12-20',20],['2026-12-23',20],['2026-12-24',50],['2026-12-27',50],['2026-12-28',100],['2027-01-04',100],['2027-01-05',50],['2027-01-07',50],['2027-01-08',20],['2027-01-11',20],['2027-01-12',0],['2027-12-28',0]];
 for(const [date,percent] of cases)for(const players of [2,10,16,21,31,40,51,60])for(const location of ['local','adler','sochi'])for(const game of ['regular','custom']){
  const base=defaults.tiers.find(t=>players<=t.max).price,fee=defaults.locations.find(l=>l.id===location).fee+(game==='custom'?defaults.customFee:0);
  const q=quote({players,location,game,date});
  assert.equal(q.seasonPercent,percent);assert.equal(q.total,Math.round(base*(100+percent)/100)+fee);assert.equal(q.deposit,Math.round(q.total/2));assert.equal(q.rounds,roundCount(players));
 }
});
test('seasonal pricing follows organizer base tariff',()=>{const s={...defaults,tiers:defaults.tiers.map(t=>({...t,price:t.price+1000}))};assert.equal(quote({...p(16),date:'2026-12-28'},s).total,38000)});
