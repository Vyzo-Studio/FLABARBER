/*
 * Modo demonstração: substitui o banco de dados por dados fictícios no
 * próprio navegador. Nada é enviado a servidores.
 */
(function () {
  "use strict";
  if (window.FLABARBER_DEMO) return;

  const BASE = "https://demo.invalid";
  const KEY = "flabarber_demo_db_v1";
  const SESSION = "flabarber_demo_session_v1";
  const memory = {};

  function read(area, key) {
    try { return window[area].getItem(key); } catch (e) { return memory[key] || null; }
  }
  function write(area, key, value) {
    try { window[area].setItem(key, value); } catch (e) { memory[key] = value; }
  }
  function remove(area, key) {
    delete memory[key];
    try { window[area].removeItem(key); } catch (e) { /* armazenamento bloqueado */ }
  }

  const uid = () => "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const pad = n => String(n).padStart(2, "0");
  function todayKey(offset) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(new Date());
    const d = new Date(parts + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + (offset || 0));
    return d.toISOString().slice(0, 10);
  }
  const toMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  const toTime = m => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
  const weekday = key => new Date(key + "T12:00:00Z").getUTCDay() || 7;
  function fail(message) { throw new Error(message); }

  function seed() {
    const services = [
      ["Barba", "Toalha quente, desenho e acabamento.", 3200, 30],
      ["Corte", "Corte sob medida com acabamento.", 4200, 30],
      ["Corte + Barba", "Corte e barba no mesmo horário.", 6800, 60],
      ["Corte + Sobrancelha", "Corte com alinhamento de sobrancelha.", 5000, 40],
      ["Corte + Barba + Sobrancelha", "Atendimento completo.", 7800, 70],
      ["Acabamento", "Pezinho, nuca e contorno.", 2000, 20],
      ["Corte + Pomada modeladora", "Corte finalizado com pomada.", 4800, 30],
      ["Hidratação capilar", "Tratamento rápido para os fios.", 3500, 20],
      ["Limpeza de pele", "Limpeza facial com vapor.", 5500, 30]
    ].map((s, i) => ({ id: "svc-" + i, name: s[0], description: s[1], price_cents: s[2], duration_minutes: s[3], sort_order: i + 1, active: true }));

    const barbers = [["b1", "Téo Marins"], ["b2", "Davi Arruda"], ["b3", "Ian Sales"]]
      .map((b, i) => ({ id: b[0], name: b[1], profile_note: "Profissional fictício", sort_order: i + 1, active: true }));

    const gallery = [
      ["portfolio", "https://images.unsplash.com/photo-1669568921948-f0346e0ee73e?auto=format&fit=crop&q=80&w=900", "Degradê médio"],
      ["portfolio", "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=900", "Barba desenhada"],
      ["interior", "https://images.unsplash.com/photo-1773904215697-e6c21fc27ac2?auto=format&fit=crop&q=80&w=1200", "Cadeiras e luz quente"],
      ["exterior", "https://images.unsplash.com/photo-1775494165568-42c0fbb4c782?auto=format&fit=crop&q=80&w=1200", "A porta de entrada"]
    ].map((g, i) => ({ id: "img-" + i, kind: g[0], image_url: g[1], caption: g[2], alt_text: "Foto ilustrativa: " + g[2], sort_order: i + 1, active: true, storage_path: null }));

    const settings = {
      business_name: "FlaBarber",
      logo_url: "assets/logo-flabarber.png",
      primary_color: "#161111",
      secondary_color: "#120f0f",
      accent_color: "#e01627",
      phone_display: "(00) 90000-0000",
      whatsapp_digits: "5500900000000",
      address: "Rua da Raça, 81 — Bairro Modelo, Cidade Fictícia",
      maps_url: "#localizacao",
      open_time: "09:00",
      close_time: "20:00",
      slot_interval_minutes: 30,
      open_weekdays: [1, 2, 3, 4, 5, 6],
      site_texts: {}
    };

    const db = { settings, services, barbers, gallery, bookings: [], blocks: [], cash: {}, transactions: [] };
    const names = ["Cliente Aurora", "Cliente Bento", "Cliente Caio", "Cliente Dante", "Cliente Enzo", "Cliente Flávio", "Cliente Gael", "Cliente Heitor"];
    const methods = ["pix", "cash", "debit", "credit"];
    let n = 0;
    function add(offset, time, serviceIndex, barberIndex, status) {
      const s = services[serviceIndex], date = todayKey(offset);
      const booking = {
        id: "bk-" + (++n), customer_name: names[n % names.length], customer_phone: "0090000000" + (n % 10),
        service: s.name, service_amount_cents: s.price_cents, service_duration_minutes: s.duration_minutes,
        barber_id: barbers[barberIndex].id, barber_name: barbers[barberIndex].name,
        booking_date: date, booking_time: time + ":00", status, payment_status: "pending",
        payment_method: null, payment_breakdown: null, admin_note: null,
        created_at: new Date(Date.now() - n * 36e5).toISOString(),
        expires_at: status === "pending" ? new Date(Date.now() + 864e5).toISOString() : null
      };
      db.bookings.push(booking);
      if (status === "completed") {
        const method = methods[n % methods.length];
        pay(db, booking, { [method]: s.price_cents }, date, false);
      }
    }
    for (let day = -12; day < 0; day++) {
      add(day, "10:00", (day + 30) % 9, (day + 30) % 3, "completed");
      add(day, "15:30", (day + 34) % 9, (day + 31) % 3, "completed");
    }
    add(0, "09:30", 1, 0, "completed");
    add(0, "11:00", 2, 1, "confirmed");
    add(0, "14:00", 4, 2, "pending");
    add(0, "17:30", 0, 0, "confirmed");
    add(1, "10:30", 3, 1, "pending");
    add(2, "16:00", 2, 0, "confirmed");
    return db;
  }

  function pay(db, booking, payments, date, historical) {
    const total = Object.values(payments).reduce((a, b) => a + Number(b || 0), 0);
    if (total !== booking.service_amount_cents) fail("A soma dos pagamentos deve ser igual ao valor do serviço.");
    Object.keys(payments).forEach(method => {
      if (!Number(payments[method])) return;
      db.transactions.push({
        id: uid(), booking_id: booking.id, transaction_type: "payment", payment_method: method,
        amount_cents: Number(payments[method]), occurred_at: new Date(date + "T15:00:00-03:00").toISOString(),
        payment_effective_date: date, is_historical_adjustment: !!historical,
        customer_name: booking.customer_name, service: booking.service, barber_name: booking.barber_name,
        appointment_date: booking.booking_date, appointment_time: booking.booking_time
      });
    });
    const used = Object.keys(payments).filter(k => Number(payments[k]) > 0);
    Object.assign(booking, {
      status: "completed", payment_status: "paid", expires_at: null,
      payment_method: used.length > 1 ? "mixed" : used[0], payment_breakdown: payments
    });
  }

  let cache = null;
  function load() {
    const raw = read("localStorage", KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (data.day === todayKey()) return data.db;
      } catch (e) { /* recria abaixo */ }
    }
    if (!raw && cache) return cache;
    const db = seed();
    save(db);
    return db;
  }
  function save(db) {
    cache = db;
    write("localStorage", KEY, JSON.stringify({ day: todayKey(), db }));
  }

  const active = b => ["pending", "confirmed", "completed"].includes(b.status) &&
    !(b.status === "pending" && b.expires_at && Date.parse(b.expires_at) < Date.now());
  const serviceByName = (db, name) => db.services.find(s => s.name === name && s.active) || fail("Serviço indisponível.");
  const bookingById = (db, id) => db.bookings.find(b => b.id === id) || fail("Agendamento não encontrado.");

  function slotStatus(db, barberId, date, time, duration) {
    const start = toMin(time), end = start + duration, s = db.settings;
    if (!s.open_weekdays.includes(weekday(date)) || start < toMin(s.open_time) || end > toMin(s.close_time)) return "outside_hours";
    if (db.blocks.some(k => k.booking_date === date && (!k.barber_id || k.barber_id === barberId) &&
      toMin(k.booking_time) >= start && toMin(k.booking_time) < end)) return "blocked";
    if (db.bookings.some(b => active(b) && b.barber_id === barberId && b.booking_date === date &&
      toMin(b.booking_time) < end && toMin(b.booking_time) + b.service_duration_minutes > start)) return "booked";
    return null;
  }

  function createBooking(db, p, status) {
    const service = serviceByName(db, p.p_service);
    const barber = db.barbers.find(b => b.id === p.p_barber_id && b.active) || fail("Selecione um profissional.");
    const time = String(p.p_booking_time).slice(0, 5);
    if (slotStatus(db, barber.id, p.p_booking_date, time, service.duration_minutes)) fail("Esse horário não está disponível.");
    const booking = {
      id: uid(), customer_name: p.p_customer_name || "Cliente não informado", customer_phone: p.p_customer_phone || "",
      service: service.name, service_amount_cents: service.price_cents, service_duration_minutes: service.duration_minutes,
      barber_id: barber.id, barber_name: barber.name, booking_date: p.p_booking_date, booking_time: time + ":00",
      status, payment_status: "pending", payment_method: null, payment_breakdown: null, admin_note: null,
      created_at: new Date().toISOString(),
      expires_at: status === "pending" ? new Date(Date.now() + 3e5).toISOString() : null
    };
    db.bookings.push(booking);
    return booking;
  }

  function totals(transactions) {
    const money = { cash: 0, pix: 0, debit: 0, credit: 0 }, count = { cash: 0, pix: 0, debit: 0, credit: 0 };
    let net = 0;
    transactions.forEach(t => {
      net += t.amount_cents;
      money[t.payment_method] = (money[t.payment_method] || 0) + t.amount_cents;
      count[t.payment_method] = (count[t.payment_method] || 0) + (t.amount_cents > 0 ? 1 : -1);
    });
    return { money, count, net };
  }
  const between = (db, a, b) => db.transactions.filter(t => t.payment_effective_date >= a && t.payment_effective_date <= b);
  const paidCount = list => new Set(list.filter(t => t.amount_cents > 0).map(t => t.booking_id)).size -
    new Set(list.filter(t => t.amount_cents < 0).map(t => t.booking_id)).size;

  const publicConfig = db => ({
    settings: db.settings,
    services: db.services.filter(s => s.active).sort((a, b) => a.sort_order - b.sort_order),
    gallery: db.gallery.filter(g => g.active !== false).sort((a, b) => a.sort_order - b.sort_order)
  });
  const list = (db, date) => db.bookings.filter(b => b.booking_date === date)
    .sort((a, b) => a.booking_time.localeCompare(b.booking_time));

  function upsert(rows, id, values) {
    const row = rows.find(r => r.id === id);
    if (row) Object.assign(row, values);
    else rows.push(Object.assign({ id: uid() }, values));
    return true;
  }

  const handlers = {
    get_public_site_config: publicConfig,
    get_public_barbers: db => db.barbers.filter(b => b.active).map(b => ({ id: b.id, name: b.name, sort_order: b.sort_order })),
    get_public_unavailable_slots_by_barber(db, p) {
      const service = serviceByName(db, p.p_service), s = db.settings, out = [];
      for (let d = new Date(p.p_start_date + "T12:00:00Z"); d.toISOString().slice(0, 10) <= p.p_end_date; d.setUTCDate(d.getUTCDate() + 1)) {
        const date = d.toISOString().slice(0, 10);
        for (let m = toMin(s.open_time); m < toMin(s.close_time); m += s.slot_interval_minutes) {
          const status = slotStatus(db, p.p_barber_id, date, toTime(m), service.duration_minutes);
          if (status) out.push({ booking_date: date, booking_time: toTime(m) + ":00", slot_status: status });
        }
      }
      return out;
    },
    get_public_booked_slots: db => db.bookings.filter(active).map(b => ({ booking_date: b.booking_date, booking_time: b.booking_time })),
    get_public_booked_slots_by_barber: (db, p) => db.bookings.filter(b => active(b) && b.barber_id === p.p_barber_id &&
      b.booking_date >= p.p_start_date && b.booking_date <= p.p_end_date).map(b => ({ booking_date: b.booking_date, booking_time: b.booking_time })),
    create_booking_request_by_barber_privacy_v1(db, p) { return createBooking(db, p, "pending").id; },

    is_flabarber_admin: () => !!read("sessionStorage", SESSION),
    admin_list_bookings_v2: (db, p) => list(db, p.p_booking_date),
    admin_list_bookings_v3: (db, p) => list(db, p.p_booking_date),
    admin_list_active_pending_bookings_v2: db => db.bookings.filter(b => b.status === "pending" && active(b)),
    admin_confirm_booking(db, p) { const b = bookingById(db, p.p_booking_id); b.status = "confirmed"; b.expires_at = null; },
    admin_reject_booking(db, p) { bookingById(db, p.p_booking_id).status = "rejected"; },
    admin_cancel_booking(db, p) { bookingById(db, p.p_booking_id).status = "cancelled"; },
    admin_complete_booking_split(db, p) {
      const b = bookingById(db, p.p_booking_id);
      if (b.payment_status === "paid") fail("Este atendimento já foi pago.");
      pay(db, b, p.p_payments, todayKey(), false);
      b.cash_received_cents = p.p_cash_received_cents || null;
      b.change_cents = p.p_cash_received_cents ? p.p_cash_received_cents - (p.p_payments.cash || 0) : null;
    },
    admin_refund_booking(db, p) {
      const b = bookingById(db, p.p_booking_id);
      if (b.payment_status !== "paid") fail("Não há pagamento para estornar.");
      db.transactions.filter(t => t.booking_id === b.id && t.transaction_type === "payment").forEach(t => {
        db.transactions.push(Object.assign({}, t, {
          id: uid(), transaction_type: "refund", amount_cents: -t.amount_cents,
          occurred_at: new Date().toISOString(), payment_effective_date: todayKey()
        }));
      });
      b.payment_status = "refunded";
    },
    admin_create_manual_booking_split_v1(db, p) {
      const b = createBooking(db, p, "confirmed");
      if (p.p_payments && Object.values(p.p_payments).some(Number)) {
        pay(db, b, p.p_payments, p.p_payment_date || todayKey(), p.p_historical_adjustment);
        if (!p.p_mark_completed) b.status = "confirmed";
      } else if (p.p_mark_completed) b.status = "completed";
      return b.id;
    },
    admin_list_blocked_slots_v2: (db, p) => db.blocks.filter(k => k.booking_date === p.p_booking_date),
    admin_list_blocked_slots: (db, p) => db.blocks.filter(k => k.booking_date === p.p_booking_date),
    admin_block_slot(db, p) { return handlers.admin_block_slot_by_barber(db, p); },
    admin_create_booking(db, p) {
      const barber = db.barbers.find(b => b.active);
      return createBooking(db, Object.assign({ p_barber_id: barber.id }, p), "confirmed").id;
    },
    admin_complete_booking(db, p) {
      const b = bookingById(db, p.p_booking_id);
      pay(db, b, { [p.p_payment_method || "pix"]: b.service_amount_cents }, todayKey(), false);
    },
    admin_block_slot_by_barber(db, p) {
      const barber = db.barbers.find(b => b.id === p.p_barber_id);
      db.blocks.push({
        id: uid(), booking_date: p.p_booking_date, booking_time: String(p.p_booking_time).slice(0, 5) + ":00",
        barber_id: barber ? barber.id : null, barber_name: barber ? barber.name : null, reason: p.p_reason
      });
    },
    admin_unblock_slot(db, p) { db.blocks = db.blocks.filter(k => k.id !== p.p_block_id); },

    admin_cash_summary(db, p) {
      const date = p.p_business_date, day = between(db, date, date), t = totals(day);
      const month = between(db, date.slice(0, 7) + "-01", date), year = between(db, date.slice(0, 4) + "-01-01", date);
      const expected = list(db, date).filter(b => ["confirmed", "completed"].includes(b.status));
      return {
        business_date: date, cash_status: db.cash[date] ? db.cash[date].status : "closed",
        received_today_cents: t.net, received_today_count: paidCount(day),
        expected_today_cents: expected.reduce((a, b) => a + b.service_amount_cents, 0), expected_today_count: expected.length,
        month_total_cents: totals(month).net, month_count: paidCount(month),
        year_total_cents: totals(year).net, year_count: paidCount(year),
        payment_totals: t.money, payment_counts: t.count
      };
    },
    admin_open_cash(db, p) {
      if (db.cash[p.p_business_date]) fail("O caixa deste dia já foi aberto.");
      db.cash[p.p_business_date] = { status: "open" };
    },
    admin_close_cash(db, p) {
      const session = db.cash[p.p_business_date];
      if (!session || session.status !== "open") fail("Não há caixa aberto.");
      session.status = "closed";
      session.close_cents = totals(between(db, p.p_business_date, p.p_business_date)).net;
    },
    admin_financial_report(db, p) {
      const items = between(db, p.p_start_date, p.p_end_date).sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
      const t = totals(items), refunds = items.filter(i => i.amount_cents < 0);
      return {
        start_date: p.p_start_date, end_date: p.p_end_date, net_total_cents: t.net, payment_totals: t.money,
        paid_booking_count: paidCount(items), financial_transaction_count: items.length,
        payment_count: items.length - refunds.length, refund_count: refunds.length,
        refund_total_cents: -refunds.reduce((a, b) => a + b.amount_cents, 0), transactions: items
      };
    },
    admin_cash_reconciliation(db, p) {
      const dates = new Set(between(db, p.p_start_date, p.p_end_date).map(t => t.payment_effective_date));
      Object.keys(db.cash).filter(d => d >= p.p_start_date && d <= p.p_end_date).forEach(d => dates.add(d));
      return {
        rows: Array.from(dates).sort().reverse().map(date => {
          const session = db.cash[date], net = totals(between(db, date, date)).net;
          const closed = session && session.status === "closed";
          return {
            date, status: session ? session.status : "none",
            original_close_cents: closed ? session.close_cents : null,
            post_close_adjustment_cents: closed ? net - session.close_cents : 0,
            reconciled_cents: net, difference_cents: closed ? net - session.close_cents : null
          };
        })
      };
    },

    admin_get_business_config: db => ({ settings: db.settings, services: db.services, barbers: db.barbers, gallery: db.gallery }),
    admin_update_business_settings(db, p) {
      Object.keys(p).forEach(key => { db.settings[key.replace(/^p_/, "")] = p[key]; });
    },
    admin_upsert_service: (db, p) => upsert(db.services, p.p_id, {
      name: p.p_name, description: p.p_description, duration_minutes: p.p_duration_minutes,
      price_cents: p.p_price_cents, active: p.p_active, sort_order: p.p_sort_order
    }),
    admin_upsert_barber: (db, p) => upsert(db.barbers, p.p_id, {
      name: p.p_name, profile_note: p.p_profile_note, active: p.p_active, sort_order: p.p_sort_order
    }),
    admin_upsert_gallery_image: (db, p) => upsert(db.gallery, p.p_id, {
      kind: p.p_kind, image_url: p.p_image_url, storage_path: p.p_storage_path, caption: p.p_caption,
      alt_text: p.p_alt_text, sort_order: p.p_sort_order, active: p.p_active
    }),
    admin_delete_gallery_image(db, p) { db.gallery = db.gallery.filter(g => g.id !== p.p_id); }
  };

  function call(name, payload) {
    const handler = handlers[name];
    if (!handler) fail("Função indisponível na demonstração: " + name);
    if (name.startsWith("admin_") && !read("sessionStorage", SESSION)) fail("Entre no painel de demonstração.");
    const db = load();
    const result = handler(db, payload || {});
    save(db);
    return result === undefined ? null : JSON.parse(JSON.stringify(result));
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async function (input, options) {
    const url = String(input && input.url ? input.url : input);
    if (!url.startsWith(BASE)) return realFetch(input, options);
    const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    try {
      return json(200, call(url.split("/rpc/")[1], JSON.parse((options && options.body) || "{}")));
    } catch (error) {
      return json(400, { message: error.message });
    }
  };

  const listeners = [];
  const uploads = {};
  const session = () => read("sessionStorage", SESSION)
    ? { user: { id: "demo-visitor", email: "visitante@demonstracao" } } : null;
  const auth = {
    async getSession() { return { data: { session: session() }, error: null }; },
    async getUser() { return { data: { user: session() && session().user }, error: null }; },
    async signInWithPassword() {
      write("sessionStorage", SESSION, "1");
      return { data: { session: session() }, error: null };
    },
    async signOut() {
      remove("sessionStorage", SESSION);
      listeners.forEach(fn => fn("SIGNED_OUT", null));
      return { error: null };
    },
    onAuthStateChange(fn) {
      listeners.push(fn);
      return { data: { subscription: { unsubscribe() {} } } };
    }
  };
  const client = {
    auth,
    async rpc(name, payload) {
      try { return { data: call(name, payload), error: null }; }
      catch (error) { return { data: null, error: { message: error.message } }; }
    },
    storage: {
      from: () => ({
        async upload(path, file) {
          if (file.size > 1024 * 1024) return { error: { message: "Na demonstração, use imagens de até 1 MB." } };
          uploads[path] = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(file);
          });
          return { data: { path }, error: null };
        },
        getPublicUrl: path => ({ data: { publicUrl: uploads[path] || "" } }),
        async remove() { return { error: null }; }
      })
    }
  };
  window.supabase = { createClient: () => client };

  window.FLABARBER_DEMO = {
    url: BASE,
    call,
    reset() { remove("localStorage", KEY); cache = null; window.location.reload(); }
  };

  /* Contatos fictícios: avisa em vez de abrir apps externos. */
  function toast(message) {
    let box = document.getElementById("demo-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "demo-toast";
      box.className = "demo-toast";
      box.setAttribute("role", "status");
      document.body.appendChild(box);
    }
    box.textContent = message;
    box.classList.add("is-visible");
    window.clearTimeout(box.timer);
    box.timer = window.setTimeout(() => box.classList.remove("is-visible"), 4000);
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", function (event) {
      const target = event.target.closest && event.target.closest('a[href^="tel:"], a[href*="wa.me"]');
      if (target) {
        event.preventDefault();
        toast("Projeto demonstrativo: este contato é fictício.");
        return;
      }
      if (event.target.closest && event.target.closest("[data-demo-reset]")) window.FLABARBER_DEMO.reset();
      if (event.target.closest && event.target.closest("[data-demo-enter]")) {
        write("sessionStorage", SESSION, "1");
        window.location.reload();
      }
    }, true);
  }
})();
