import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdminAccess,cookieToken,sessionCookie,sameOrigin} from './admin-auth.mjs';
function setup(){let n=0,t=0;const access=createAdminAccess({adminIds:['7'],random:()=>String(++n).padStart(48,'0'),now:()=>t});return {access,advance:v=>{t+=v}}}
test('only allowlisted administrator can issue code',()=>{const {access}=setup();assert.equal(access.issue('8'),null);assert.ok(access.issue('7'))});
test('one-time code and newer code revokes old code',()=>{const {access}=setup(),old=access.issue('7'),code=access.issue('7');assert.equal(access.exchange(old),null);const session=access.exchange(code);assert.equal(access.exchange(code),null);assert.equal(access.authenticate(session).id,'7');access.revoke(session);assert.equal(access.authenticate(session),null)});
test('codes and sessions expire',()=>{const x=setup(),code=x.access.issue('7');x.advance(300001);assert.equal(x.access.exchange(code),null);const session=x.access.exchange(x.access.issue('7'));x.advance(43200001);assert.equal(x.access.authenticate(session),null)});
test('new session revokes previous session',()=>{const {access}=setup(),s=access.exchange(access.issue('7')),n=access.exchange(access.issue('7'));assert.equal(access.authenticate(s),null);assert.ok(access.authenticate(n))});
test('cookie and origin controls',()=>{const token='a'.repeat(48),cookie=sessionCookie(token);assert.ok(cookie.includes('HttpOnly; Secure; SameSite=Strict'));assert.equal(cookieToken(cookie),token);assert.equal(cookieToken('x=123'), '');assert.ok(sameOrigin('https://example.com','https://example.com/'));assert.equal(sameOrigin('https://evil.com','https://example.com'),false)});
