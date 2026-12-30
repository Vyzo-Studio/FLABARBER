const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const bag = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };
const window = { localStorage: bag(), sessionStorage: bag(), fetch: async () => { throw new Error('rede não deveria ser usada'); } };
const ctx = { window, Response, Intl, Date, JSON, Math, Set, Object, Array, String, Number, Error, Promise };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../demo-backend.js'), 'utf8'), ctx);
const { call } = window.FLABARBER_DEMO;

assert.throws(() => call('admin_get_business_config'), /painel/);
window.sessionStorage.setItem('flabarber_demo_session_v1', '1');
const config = call('get_public_site_config');
assert.equal(config.settings.business_name, 'FlaBarber');
const barber = call('get_public_barbers')[0].id;

let date = new Date(); do { date.setUTCDate(date.getUTCDate() + 7); } while (date.getUTCDay() === 0);
const key = date.toISOString().slice(0, 10);
const booking = { p_service: 'Corte', p_barber_id: barber, p_booking_date: key, p_booking_time: '13:00', p_customer_name: 'Teste', p_customer_phone: '11900000000' };
const id = call('create_booking_request_by_barber_privacy_v1', booking);
assert.throws(() => call('create_booking_request_by_barber_privacy_v1', booking), /disponível/);
assert.ok(call('get_public_unavailable_slots_by_barber', { p_barber_id: barber, p_service: 'Corte', p_start_date: key, p_end_date: key }).some(s => s.booking_time === '13:00:00' && s.slot_status === 'booked'));

call('admin_confirm_booking', { p_booking_id: id });
assert.throws(() => call('admin_complete_booking_split', { p_booking_id: id, p_payments: { pix: 1 } }), /soma/);
call('admin_complete_booking_split', { p_booking_id: id, p_payments: { pix: 2200, cash: 2000 }, p_cash_received_cents: 5000 });
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const report = () => call('admin_financial_report', { p_start_date: today, p_end_date: today });
const before = report().net_total_cents;
call('admin_refund_booking', { p_booking_id: id });
assert.equal(report().net_total_cents, before - 4200);
assert.throws(() => call('admin_refund_booking', { p_booking_id: id }));

window.fetch('https://demo.invalid/rest/v1/rpc/get_public_barbers', { body: '{}' })
  .then(r => r.json()).then(list => { assert.equal(list.length, 3); console.log('PASS demo: agenda sem conflito, acesso ao painel, pagamento dividido e estorno'); });
