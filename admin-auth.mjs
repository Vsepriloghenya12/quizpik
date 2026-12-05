export const SESSION_MS=12*3600000,REMEMBER_MS=30*86400000;
export function createAdminAccess({verify,random,key,store,rotate,now=()=>Date.now()}){
 let attempts=[];
 function login(password,remember){
  const t=now();attempts=attempts.filter(x=>x>t-10*60000);
  if(attempts.length>=8)return {error:'Слишком много попыток. Повторите через 10 минут.',status:429};
  attempts.push(t);
  if(typeof password!=='string'||password.length>256||!verify(password))return {error:'Неверный пароль',status:401};
  attempts=[];store.cleanup(t);
  const token=random(),ttl=remember===true?REMEMBER_MS:SESSION_MS;
  store.put(key(token),t+ttl);return {token,remember:remember===true};
 }
 function authenticate(token){if(!/^[a-f0-9]{48}$/.test(token||''))return null;const t=now();store.cleanup(t);const record=store.get(key(token));return record&&record.expires>t?{id:'browser-admin',admin:true,name:'Организатор',browser:true}:null;}
 function revoke(token){if(/^[a-f0-9]{48}$/.test(token||''))store.remove(key(token));}
 function changePassword(token,current,next,repeat){
  if(!authenticate(token))return {status:401,error:'Войдите заново'};
  if(typeof next!=='string'||next.length<12||next.length>128||!next.trim())return {status:400,error:'Новый пароль должен содержать от 12 до 128 символов'};
  if(next!==repeat)return {status:400,error:'Новые пароли не совпадают'};
  if(next===current)return {status:400,error:'Новый пароль должен отличаться от текущего'};
  const t=now();attempts=attempts.filter(x=>x>t-10*60000);
  if(attempts.length>=8)return {status:429,error:'Слишком много попыток. Повторите через 10 минут.'};
  attempts.push(t);
  if(typeof current!=='string'||current.length>256||!verify(current))return {status:400,error:'Неверный текущий пароль'};
  if(typeof rotate!=='function')return {status:503,error:'Смена пароля недоступна'};
  rotate(next);attempts=[];return {status:200,ok:true};
 }
 return {login,authenticate,revoke,changePassword};
}
export function cookieToken(header){const m=String(header||'').match(/(?:^|;\s*)__Host-quizpik_admin=([a-f0-9]{48})(?:;|$)/);return m?.[1]||'';}
export const sessionCookie=(token,remember=false)=>'__Host-quizpik_admin='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict'+(!token?'; Max-Age=0':remember?'; Max-Age=2592000':'');
export function sameOrigin(origin,publicUrl){const expected=String(publicUrl||'').replace(/\/$/,'');return /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(expected)&&origin===expected;}
