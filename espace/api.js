// Couche d'accès aux données : Supabase en production, stockage local en mode démo.
(function () {
  const C = window.HP_CONFIG;
  const configured = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const live = configured;
  const sb = configured && window.supabase ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;
  const need = () => { if (!sb) throw new Error('Connexion impossible. Vérifiez votre internet puis rechargez la page.'); };

  // ---------- mode démo ----------
  const KEY = 'hp-demo-orders';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const save = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
  const digits = (s) => String(s || '').replace(/\D/g, '');
  const mkCode = () => { const ch = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c = 'HP-'; for (let i = 0; i < 6; i++) c += ch[Math.floor(Math.random() * ch.length)]; return c; };

  const demo = {
    async createOrder(service, price, pay, client) {
      const ph = digits(client.phone);
      if (ph.length < 8) throw new Error('phone_invalid');
      const a = load(); const now = new Date().toISOString();
      const o = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), code: mkCode(), created_at: now, updated_at: now, service, price, pay_method: pay, status: 'pending_payment', client, phone_key: ph.slice(-4), plan: null, coach_note: null };
      a.unshift(o); save(a); return o.code;
    },
    async getOrder(code, phone4) {
      const o = load().find(x => x.code === String(code).trim().toUpperCase() && x.phone_key === digits(phone4).slice(-4));
      if (!o) return null;
      return { code: o.code, created_at: o.created_at, updated_at: o.updated_at, service: o.service, price: o.price, pay_method: o.pay_method, status: o.status, name: o.client.name, plan: o.status === 'sent' ? o.plan : null, coach_note: o.coach_note };
    },
    async signIn(email, pass) { if (!email || !pass) throw new Error('Identifiants requis'); sessionStorage.setItem('hp-demo-coach', email); return { email }; },
    async signOut() { sessionStorage.removeItem('hp-demo-coach'); },
    async session() { const e = sessionStorage.getItem('hp-demo-coach'); return e ? { email: e } : null; },
    async isCoach() { return true; },
    async listOrders() { return load(); },
    async updateOrder(id, patch) { const a = load(); const i = a.findIndex(x => x.id === id); if (i < 0) throw new Error('not_found'); a[i] = { ...a[i], ...patch, updated_at: new Date().toISOString() }; save(a); return a[i]; },
    async deleteOrder(id) { save(load().filter(x => x.id !== id)); }
  };

  // ---------- Supabase ----------
  const prod = {
    async createOrder(service, price, pay, client) { need();
      const { data, error } = await sb.rpc('create_order', { p_service: service, p_price: price, p_pay: pay, p_client: client });
      if (error) throw new Error(error.message); return data;
    },
    async getOrder(code, phone4) { need();
      const { data, error } = await sb.rpc('get_order', { p_code: code, p_phone4: phone4 });
      if (error) throw new Error(error.message); return (data && data[0]) || null;
    },
    async signIn(email, pass) { need();
      const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : error.message);
      return data.user;
    },
    async signOut() { need(); await sb.auth.signOut(); },
    async session() { need(); const { data } = await sb.auth.getSession(); return data.session ? data.session.user : null; },
    async isCoach() {
      need();
      const r = await sb.rpc('is_coach');
      if (!r.error) { window.HP_LAST_ERR = r.data ? '' : 'is_coach = false'; return !!r.data; }
      const t = await sb.from('admins').select('email').limit(1);
      window.HP_LAST_ERR = (r.error && r.error.message) + (t.error ? ' | ' + t.error.message : '');
      return !t.error && t.data && t.data.length > 0;
    },
    async listOrders() { need(); const { data, error } = await sb.from('orders').select('*').order('created_at', { ascending: false }); if (error) throw new Error(error.message); return data; },
    async updateOrder(id, patch) { need(); const { data, error } = await sb.from('orders').update(patch).eq('id', id).select().single(); if (error) throw new Error(error.message); return data; },
    async deleteOrder(id) { need(); const { error } = await sb.from('orders').delete().eq('id', id); if (error) throw new Error(error.message); }
  };

  window.HP_API = Object.assign(live ? prod : demo, { live });

  // ---------- outils communs ----------
  window.HP_UTIL = {
    price: (p) => (p ? p + ' DH' : 'Sur devis'),
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    date: (iso) => { try { return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } },
    STATUS: {
      pending_payment: { label: 'En attente du paiement', step: 1 },
      paid:            { label: 'Paiement reçu', step: 2 },
      in_progress:     { label: 'Programme en préparation', step: 3 },
      sent:            { label: 'Programme disponible', step: 4 },
      cancelled:       { label: 'Commande annulée', step: 0 }
    }
  };
})();
