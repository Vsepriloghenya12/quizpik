// Channel booking buttons. Only the configured channel and trusted organizers may modify posts.
export const bookingLink=username=>'https://t.me/'+username+'?startapp=booking';
export function bookingMarkup(rows,username){
 const url=bookingLink(username),old=Array.isArray(rows)?rows:[];
 if(old.some(row=>row.some(b=>b.url===url)))return old;
 return [...old,[{text:'Забронировать дату',url}]];
}
export function createChannelHandler({call,load,tx,adminIds}){
 let me;
 async function bot(){
  if(!me)me=await call('getMe',{});
  if(!me?.username||!me?.id)throw Error('Не удалось определить имя бота.');
  return me;
 }
 async function verify(ref){
  const chat=await call('getChat',{chat_id:ref});
  if(chat?.type!=='channel')throw Error('Укажите канал Telegram.');
  const self=await bot(),member=await call('getChatMember',{chat_id:chat.id,user_id:self.id});
  if(member?.status!=='creator'&&!(member?.status==='administrator'&&member.can_edit_messages))throw Error('Добавьте бота в администраторы канала с правом редактирования сообщений.');
  return chat;
 }
 async function bind(ref){
  const chat=await verify(ref);
  tx(x=>{x.bookingChannel={id:String(chat.id),title:chat.title||'КвизПик',username:chat.username||''}});
  return chat;
 }
 async function add(post){
  const self=await bot(),old=post.reply_markup?.inline_keyboard||[],rows=bookingMarkup(old,self.username);
  if(rows===old)return;
  await call('editMessageReplyMarkup',{chat_id:post.chat.id,message_id:post.message_id,reply_markup:{inline_keyboard:rows}});
 }
 async function tell(id,text){await call('sendMessage',{chat_id:id,text});}
 async function handle(update){
  const change=update.my_chat_member;
  if(change?.chat?.type==='channel'&&adminIds.includes(String(change.from?.id))&&!load().bookingChannel&&change.new_chat_member?.status==='administrator'&&change.new_chat_member.can_edit_messages){
   const chat=await bind(change.chat.id);
   try{await tell(change.from.id,'Канал «'+(chat.title||'КвизПик')+'» подключён. Под новыми постами будет появляться кнопка «Забронировать дату». Для старых постов без кнопок: /button ID_поста.');}catch{}
   return true;
  }
  const post=update.channel_post,linked=load().bookingChannel;
  if(post){
   if(!linked||String(post.chat?.id)!==linked.id||!post.message_id||!(post.text||post.photo||post.video||post.animation||post.document||post.audio||post.voice||post.poll||post.sticker))return true;
   // An album should have a single CTA, not one per photo. Record only successful edits.
   const group=post.media_group_id?String(post.media_group_id):null;
   if(group&&load().bookingAlbums?.includes(group))return true;
   await add(post);
   if(group)tx(x=>{x.bookingAlbums=[...(x.bookingAlbums||[]),group].slice(-100)});
   return true;
  }
  const m=update.message;
  if(m?.chat?.type!=='private'||!adminIds.includes(String(m.from?.id)))return false;
  const text=String(m.text||'').trim();
  if(text==='/channel'||text.startsWith('/channel ')){
   const ref=text.slice(8).trim();
   if(!ref){await tell(m.chat.id,linked?'Подключён канал «'+linked.title+'». Для изменения: /channel @имя_канала. Для старого поста без кнопок: /button ID_поста.':'Добавьте меня в администраторы канала с правом редактирования сообщений, затем отправьте /channel @имя_канала или /channel -100… (ID закрытого канала).');return true;}
   if(!/^(@[A-Za-z0-9_]+|-100\d+)$/.test(ref)){await tell(m.chat.id,'Формат: /channel @имя_канала или /channel -100…');return true;}
   const chat=await bind(ref);
   await tell(m.chat.id,'Канал «'+(chat.title||'КвизПик')+'» подключён. Новые посты будут получать кнопку автоматически. Для старых постов без кнопок: /button ID_поста.');
   return true;
  }
  if(text==='/button'||text.startsWith('/button ')){
   if(!linked){await tell(m.chat.id,'Сначала подключите канал командой /channel @имя_канала.');return true;}
   const arg=text.slice(7).trim();
   let id=/^\d+$/.test(arg)?Number(arg):0;
   if(!id){const match=arg.match(/^https:\/\/t\.me\/(?:(c)\/(\d+)|([A-Za-z0-9_]+))\/(\d+)\/?(?:\?.*)?$/);if(match&&((match[1]&&'-100'+match[2]===linked.id)||(!match[1]&&linked.username&&match[3].toLowerCase()===linked.username.toLowerCase())))id=Number(match[4]);}
   if(!Number.isSafeInteger(id)||id<1){await tell(m.chat.id,'Отправьте /button и ссылку на пост подключённого канала либо его числовой ID. Используйте только для постов без существующих кнопок.');return true;}
   await verify(Number(linked.id));
   await add({chat:{id:Number(linked.id)},message_id:id});
   await tell(m.chat.id,'Кнопка «Забронировать дату» добавлена к посту '+id+'.');
   return true;
  }
  if(m.forward_origin?.type==='channel'){
   const f=m.forward_origin;await tell(m.chat.id,'Канал: '+(f.chat.title||'')+'\nID: '+f.chat.id+'\nПост: '+f.message_id+'\nПодключение: /channel '+f.chat.id+'\nКнопка на старом посте без других кнопок: /button '+f.message_id);return true;
  }
  return false;
 }
 return handle;
}
