export function createAdminAccess({adminIds,random,now=()=>Date.now()}){
 const codes=new Map(),sessions=new Map(),allowed=id=>adminIds.includes(String(id));
 const cleanup=()=>{const t=now();for(const map of [codes,sessions])for(const [key,r] of map)if(r.expires<=t||!allowed(r.id))map.delete(key)};
 const issue=id=>{id=String(id);if(!allowed(id))return null;cleanup();for(const [key,r] of codes)if(r.id===id)codes.delete(key);const code=random();codes.set(code,{id,expires:now()+300000});return code};
 const exchange=code=>{cleanup();if(typeof code!=='string'||!/^[a-f0-9]{48}$/.test(code))return null;const r=codes.get(code);if(!r)return null;codes.delete(code);for(const [key,s] of sessions)if(s.id===r.id)sessions.delete(key);const token=random();sessions.set(token,{id:r.id,expires:now()+43200000});return token};
 const authenticate=token=>{cleanup();const r=sessions.get(token);return r?{id:r.id,admin:true,name:'Организатор',browser:true}:null};
 return {issue,exchange,authenticate,revoke:token=>sessions.delete(token)};
}
export function cookieToken(header){const m=String(header||'').match(/(?:^|;\s*)__Host-quizpik_admin=([a-f0-9]{48})(?:;|$)/);return m?.[1]||'';}
export const sessionCookie=token=>'__Host-quizpik_admin='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+(token?43200:0);
export function sameOrigin(origin,publicUrl){const expected=String(publicUrl||'').replace(/\/$/,'');return /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(expected)&&origin===expected;}
