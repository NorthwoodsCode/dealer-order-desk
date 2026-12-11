import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arrivalWindow,age,verifiedMessage} from '../../src/dealer-order-desk-web/src/time.ts';
const clean=s=>s.replace(/[\u2009\u202f\u00a0]/g,' ');
test('arrival uses Central calendar day, even when UTC is tomorrow',()=>{
  const text=clean(arrivalWindow('2026-12-11T04:10:00Z','2026-12-11T04:25:00Z',Date.parse('2026-12-11T03:00:00Z')));
  assert.match(text,/^Today, 10:10.*10:25 PM Central$/);assert.doesNotMatch(text,/:00/);
});
test('arrival crossing Central midnight labels both days',()=>{
  const text=clean(arrivalWindow('2026-12-11T05:55:00Z','2026-12-11T06:10:00Z',Date.parse('2026-12-11T03:00:00Z')));
  assert.match(text,/Today, 11:55 PM CST/);assert.match(text,/Dec 11, 2026, 12:10 AM CST/);
});
test('future arrival includes its date instead of Today',()=>{
  assert.match(arrivalWindow('2026-12-12T16:00:00Z','2026-12-12T16:15:00Z',Date.parse('2026-12-11T16:00:00Z')),/^Dec 12, 2026,/);
});
test('fall-back repeated hour shows distinct zone abbreviations',()=>{
  const text=clean(arrivalWindow('2026-11-01T06:50:00Z','2026-11-01T07:05:00Z',Date.parse('2026-11-01T06:00:00Z')));
  assert.match(text,/1:50 AM CDT.*1:05 AM CST/);
});
test('spring-forward window keeps both offsets explicit',()=>{
  const text=clean(arrivalWindow('2026-03-08T07:55:00Z','2026-03-08T08:10:00Z',Date.parse('2026-03-08T06:00:00Z')));
  assert.match(text,/1:55 AM CST.*3:10 AM CDT/);
});
test('verification copy ages at the minute boundary without changing its timestamp',()=>{
  const at='2026-12-11T03:00:00Z',t=Date.parse(at);
  assert.equal(verifiedMessage(at,t+59999),'Order information verified just now.');
  assert.equal(verifiedMessage(at,t+60000),'Order information verified 1 minute ago.');
  assert.equal(age(at,t+3600000),'1 hour ago');assert.equal(age(at,t+86400000),'1 day ago');
  assert.equal(age(at,t-5000),'less than a minute ago');
});
