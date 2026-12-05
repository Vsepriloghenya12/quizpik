import test from 'node:test';
import assert from 'node:assert/strict';
import {customerLink,bookingNotice,sendBookingNotice} from './contact.mjs';
const order={user:'123456789',customer:'Клиент',telegramUsername:'quiz_client',date:'2027-01-15',time:'18:00',gameName:'Квиз',players:16,address:'Ресторан',contact:'Контакт',total:18000,deposit:9000};
test('validated username forms Telegram contact link',()=>assert.equal(customerLink(order),'https://t.me/quiz_client'));
test('missing or invalid username uses authenticated numeric ID',()=>{assert.equal(customerLink({...order,telegramUsername:''}),'tg://user?id=123456789');assert.equal(customerLink({...order,telegramUsername:'bad/link'}),'tg://user?id=123456789');assert.equal(customerLink({...order,user:'manual'}),'');});
test('booking notice includes payment and chat button',()=>{const n=bookingNotice(order);assert.ok(n.text.includes('Предоплата: 9000 ₽'));assert.equal(n.reply_markup.inline_keyboard[0][0].url,'https://t.me/quiz_client');});
test('if Telegram rejects contact button retry with contact details',async()=>{let calls=[];await sendBookingNotice(async(m,p)=>{calls.push(p);if(p.reply_markup)throw Error('button rejected');return true;},1,order);assert.equal(calls.length,2);assert.equal(calls[1].reply_markup,undefined);assert.ok(calls[1].text.includes('Контакт: Контакт'));});
