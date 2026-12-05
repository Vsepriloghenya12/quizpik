export function telegramUsername(value){return /^[A-Za-z0-9_]{1,32}$/.test(String(value||''))?String(value):'';}
export function customerLink(order){const id=String(order.user||'');if(!/^[1-9]\d{0,15}$/.test(id))return '';const name=telegramUsername(order.telegramUsername);return name?'https://t.me/'+name:'tg://user?id='+id;}
export function bookingNotice(o){
 const user=telegramUsername(o.telegramUsername),url=customerLink(o);
 const text=['Новая заявка — КвизПик','Клиент: '+(o.customer||'Не указано')+(user?' (@'+user+')':''),'Дата: '+o.date+' · '+o.time,'Игра: '+o.gameName,'Участники: '+o.players,'Площадка: '+o.address,'Контакт: '+o.contact,'Стоимость: '+o.total+' ₽','Предоплата: '+o.deposit+' ₽','Telegram ID: '+o.user,'Свяжитесь с клиентом для согласования оплаты.'].join('\n');
 return {text,...(url?{reply_markup:{inline_keyboard:[[{text:'Написать клиенту',url}]]}}:{})};
}
export async function sendBookingNotice(call,chatId,o){
 const notice=bookingNotice(o);try{return await call('sendMessage',{chat_id:chatId,...notice});}catch(e){if(!notice.reply_markup)throw e;return await call('sendMessage',{chat_id:chatId,text:notice.text});}
}
