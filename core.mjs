export const defaults={tiers:[{max:9,price:10000},{max:15,price:15000},{max:20,price:18000},{max:30,price:22000},{max:39,price:26000},{max:50,price:30000},{max:60,price:35000}],locations:[{id:'local',name:'Красная Поляна и курорты',fee:0,buffer:30},{id:'adler',name:'Адлер',fee:3000,buffer:90},{id:'sochi',name:'Сочи',fee:5000,buffer:120}],customFee:3000,deposit:50,holdHours:24,open:'10:00',close:'23:00'};
// Новогодний сезон 2026–2027. Только базовая стоимость игры.
export const seasonalPeriods=Object.freeze([
 {from:'2026-12-20',to:'2026-12-23',percent:20,label:'20–23 декабря'},
 {from:'2026-12-24',to:'2026-12-27',percent:50,label:'24–27 декабря'},
 {from:'2026-12-28',to:'2027-01-04',percent:100,label:'28 декабря — 4 января'},
 {from:'2027-01-05',to:'2027-01-07',percent:50,label:'5–7 января'},
 {from:'2027-01-08',to:'2027-01-11',percent:20,label:'8–11 января'}
]);
export const seasonalPercent=date=>seasonalPeriods.find(p=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>=p.from&&date<=p.to)?.percent??0;
export const formats=['Своя игра','Классический квиз','Раунд с подсказками','Блиц','Раунд со ставками'];
export const roundCount=n=>n<=9?2:n<=20?3:4;
export function quote(p,s=defaults){const n=Number(p.players);if(!Number.isInteger(n)||n<2||n>60)throw Error('Для групп вне диапазона 2–60 нужен индивидуальный расчёт');const tier=s.tiers.find(t=>n<=t.max),loc=s.locations.find(l=>l.id===p.location);if(!tier||!loc)throw Error('Не найдены условия тарифа');const rounds=roundCount(n),seasonPercent=seasonalPercent(p.date),basePrice=tier.price,seasonalPrice=Math.round(basePrice*(100+seasonPercent)/100),cost=seasonalPrice+loc.fee+(p.game==='custom'?s.customFee:0);return {rounds,duration:rounds*30,basePrice,seasonPercent,seasonalPrice,total:cost,deposit:Math.round(cost*s.deposit/100),buffer:loc.buffer,location:loc.name};}
export function interval(date,time,q){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))throw Error('Некорректная дата или время');const start=Date.parse(`${date}T${time}:00+03:00`);if(!Number.isFinite(start)||new Date(start+10800000).toISOString().slice(0,16)!==`${date}T${time}`)throw Error('Некорректная дата или время');return {start,end:start+q.duration*60000,from:start-q.buffer*60000,to:start+(q.duration+q.buffer)*60000};}
export const overlaps=(a,b)=>a.from<b.to&&a.to>b.from;
export const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
// A day off is a persistent calendar block, from midnight to midnight Moscow time.
export function closeCalendarDay(state,date,id,now=Date.now()){
 const from=interval(date,'00:00',{duration:0,buffer:0}).start,to=from+86400000;
 if(to<=now)throw Error('Нельзя закрыть прошедшую дату');
 const existing=state.blocks.find(b=>b.fullDay===true&&b.date===date);
 if(existing)return existing;
 if(state.orders.some(o=>['request','hold','confirmed'].includes(o.status)&&
   (o.date===date||overlaps({from,to},o))))throw Error('На эту дату уже есть заявка или бронь. Сначала урегулируйте её.');
 const block={id,from,to,date,time:'00:00',name:'Выходной',fullDay:true};
 state.blocks.push(block);return block;
}
export function reopenCalendarDay(state,date){
 interval(date,'00:00',{duration:0,buffer:0});
 state.blocks=state.blocks.filter(b=>!(b.fullDay===true&&b.date===date));
 return {ok:true};
}
export function slots(date,q,s,busy,now=Date.now()){let [h,m]=s.open.split(':').map(Number),[eh,em]=s.close.split(':').map(Number),result=[];for(let t=h*60+m;t+q.duration<=eh*60+em;t+=30){const time=`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`,i=interval(date,time,q);if(i.from>=now&&!busy.some(b=>overlaps(i,b)))result.push(time);}return result;}

export function monthAvailability(month,q,s,busy,now=Date.now()){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Некорректный месяц');
 const [y,m]=month.split('-').map(Number);
 if(y<2000||y>2100)throw Error('Некорректный месяц');
 const days=new Date(Date.UTC(y,m,0)).getUTCDate(),current=new Date(now+10800000).toISOString().slice(0,10),result={};
 for(let i=1;i<=days;i++){
  const date=month+'-'+String(i).padStart(2,'0');
  if(date<current){result[date]='past';continue;}
  const free=slots(date,q,s,busy,now),possible=slots(date,q,s,[],now);
  result[date]=!free.length?'busy':free.length<possible.length?'partial':'free';
 }
 return result;
}
