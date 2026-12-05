import test from 'node:test';
import assert from 'node:assert/strict';
import {bookingLink,bookingMarkup,createChannelHandler} from './channel.mjs';
function setup(){
 let state={},calls=[];
 const chat={id:-1001234567890,type:'channel',title:'КвизПик',username:'quizpik_test'};
 const call=async(method,p)=>{calls.push({method,p});if(method==='getMe')return {id:123,username:'quizpik_test_bot'};if(method==='getChat')return chat;if(method==='getChatMember')return {status:'administrator',can_edit_messages:true};return true};
 const handle=createChannelHandler({call,load:()=>state,tx:fn=>fn(state),adminIds:['7']});
 const msg=text=>({message:{chat:{id:7,type:'private'},from:{id:7},text}});
 const post=(id,extra={})=>({channel_post:{chat,message_id:id,text:'Пост',...extra}});
 return {state,calls,handle,msg,post,chat};
}
test('direct mini app link and no duplicate button',()=>{assert.equal(bookingLink('quizpik_test_bot'),'https://t.me/quizpik_test_bot?startapp=booking');const original=[[{text:'Сайт',url:'https://example.com'}]],rows=bookingMarkup(original,'quizpik_test_bot');assert.equal(rows.length,2);assert.equal(rows[1][0].text,'Забронировать дату');assert.equal(bookingMarkup(rows,'quizpik_test_bot'),rows);});
test('only configured channel receives automatic buttons',async()=>{const x=setup();await x.handle(x.post(1));assert.equal(x.calls.length,0);await x.handle(x.msg('/channel @quizpik_test'));await x.handle(x.post(2));await x.handle({channel_post:{chat:{id:-100999},message_id:3,text:'other'}});const edits=x.calls.filter(c=>c.method==='editMessageReplyMarkup');assert.equal(edits.length,1);assert.equal(edits[0].p.message_id,2);});
test('administrator can attach old post, other users cannot',async()=>{const x=setup();await x.handle(x.msg('/channel @quizpik_test'));await x.handle({message:{chat:{id:8,type:'private'},from:{id:8},text:'/button 9'}});await x.handle(x.msg('/button https://t.me/quizpik_test/10'));assert.equal(x.calls.filter(c=>c.method==='editMessageReplyMarkup').length,1);});
test('album receives only one button for sequential updates',async()=>{const x=setup();await x.handle(x.msg('/channel @quizpik_test'));await x.handle(x.post(3,{media_group_id:'a'}));await x.handle(x.post(4,{media_group_id:'a'}));assert.equal(x.calls.filter(c=>c.method==='editMessageReplyMarkup').length,1);});
test('authorized bot administrator addition links channel',async()=>{const x=setup();await x.handle({my_chat_member:{chat:x.chat,from:{id:7},new_chat_member:{status:'administrator',can_edit_messages:true}}});assert.equal(x.state.bookingChannel.id,String(x.chat.id));});
