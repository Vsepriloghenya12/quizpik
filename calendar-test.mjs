import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,quote,interval,slots,monthAvailability,closeCalendarDay,reopenCalendarDay} from './core.mjs';
const date='2027-01-15',now=Date.parse('2027-01-01T00:00:00+03:00'),q=quote({players:16,location:'local'},defaults);
test('month: green free, orange partially occupied, red no suitable starts',()=>{const busy=[interval(date,'15:00',q),{from:Date.parse('2027-01-16T00:00:00+03:00'),to:Date.parse('2027-01-17T00:00:00+03:00')}];const days=monthAvailability('2027-01',q,defaults,busy,now);assert.equal(days['2027-01-14'],'free');assert.equal(days[date],'partial');assert.equal(days['2027-01-16'],'busy');assert.equal(Object.keys(days).length,31)});
test('travel and duration change available times',()=>{const other={from:Date.parse(date+'T00:00:00+03:00'),to:Date.parse(date+'T20:00:00+03:00')},small=quote({players:2,location:'local'},defaults),large=quote({players:40,location:'sochi'},defaults);assert.equal(monthAvailability('2027-01',small,defaults,[other],now)[date],'partial');assert.equal(monthAvailability('2027-01',large,defaults,[other],now)[date],'busy');assert.ok(slots(date,small,defaults,[other],now).length>0)});
test('past dates and elapsed preparation time unavailable',()=>{const late=Date.parse(date+'T22:00:00+03:00'),days=monthAvailability('2027-01',q,defaults,[],late);assert.equal(days['2027-01-14'],'past');assert.equal(days[date],'busy');assert.equal(days['2027-01-16'],'free')});
test('leap February and invalid month',()=>{assert.equal(Object.keys(monthAvailability('2028-02',q,defaults,[],now)).length,29);assert.throws(()=>monthAvailability('2027-13',q,defaults,[],now))});

test('day off blocks all slots across player counts and locations, reopens without deleting partial block',()=>{
 const partial={id:'partial',date,from:interval(date,'15:00',{duration:0,buffer:0}).start,to:interval(date,'16:00',{duration:0,buffer:0}).start};
 const state={blocks:[partial],orders:[]};
 const block=closeCalendarDay(state,date,'day-off',now);
 assert.equal(block.to-block.from,86400000);assert.equal(block.fullDay,true);
 assert.equal(closeCalendarDay(state,date,'duplicate',now).id,block.id);assert.equal(state.blocks.length,2);
 for(const players of [2,9,16,30,40,60])for(const location of ['local','adler','sochi']){
  const q=quote({players,location,date});assert.equal(slots(date,q,defaults,state.blocks,now).length,0);
  assert.equal(monthAvailability('2027-01',q,defaults,state.blocks,now)[date],'busy');
 }
 assert.ok(slots('2027-01-16',q,defaults,state.blocks,now).length>0);
 reopenCalendarDay(state,date);assert.equal(state.blocks.length,1);assert.equal(state.blocks[0].id,'partial');
 assert.equal(monthAvailability('2027-01',q,defaults,state.blocks,now)[date],'partial');
 reopenCalendarDay(state,date);assert.equal(state.blocks.length,1);
});
test('day off refuses to overwrite a request, reservation or confirmed booking',()=>{
 for(const status of ['request','hold','confirmed']){
  const state={blocks:[],orders:[{...interval(date,'15:00',q),date,status}]};
  assert.throws(()=>closeCalendarDay(state,date,'id',now));assert.equal(state.blocks.length,0);assert.equal(state.orders[0].status,status);
 }
 const state={blocks:[],orders:[{...interval(date,'15:00',q),date,status:'cancelled'}]};
 assert.equal(closeCalendarDay(state,date,'id',now).fullDay,true);
});
test('day off validates dates and handles leap days and year changes',()=>{
 for(const date of ['2027-02-31','2027-13-01','2027-1-01','2026-12-31'])assert.throws(()=>closeCalendarDay({blocks:[],orders:[]},date,'id',now));
 for(const date of ['2027-12-31','2028-02-29']){
  const state={blocks:[],orders:[]};const b=closeCalendarDay(state,date,'id',now);assert.equal(b.to-b.from,86400000);
 }
});
