
const CONFIG = window.AQ_CONFIG || { supabaseUrl: "", supabaseAnonKey: "", whatsappNumber: "919622419388" };
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
let aqSupabaseClient = null;

document.addEventListener('DOMContentLoaded', () => {
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
  $$('.faq-q').forEach(b => b.addEventListener('click', () => {
    const a = b.nextElementSibling;
    a.hidden = !a.hidden;
    b.setAttribute('aria-expanded', String(!a.hidden));
  }));
});

function waLink(message) {
  return `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

function getAQSupabaseClient() {
  if (aqSupabaseClient) return aqSupabaseClient;
  if (!CONFIG.supabaseUrl || !CONFIG.supabaseAnonKey || !window.supabase) return null;

  // The project URL must be the root URL, not the REST endpoint.
  const cleanUrl = String(CONFIG.supabaseUrl).trim().replace(/\/+$/, '').replace(/\/rest\/v1$/i, '');
  aqSupabaseClient = window.supabase.createClient(cleanUrl, String(CONFIG.supabaseAnonKey).trim());
  return aqSupabaseClient;
}

async function saveAppointment(data) {
  try {
    const client = getAQSupabaseClient();
    if (!client) {
      return { ok: false, message: 'Database configuration is missing. Check config.js.' };
    }

    const row = {
      name: String(data.name || '').trim(),
      phone: String(data.phone || '').trim(),
      service: String(data.service || '').trim(),
      preferred_date: data.preferred_date,
      preferred_time: String(data.preferred_time || '').trim(),
      age: data.age ? Number.parseInt(data.age, 10) : null,
      reason: String(data.reason || '').trim() || null,
      safety_info: String(data.safety_info || '').trim() || null
    };

    const { error } = await client.from('appointment_requests').insert(row);
    if (error) {
      console.error('AQ appointment database error:', error);
      return { ok: false, message: `${error.message} (${error.code || 'no code'})` };
    }
    return { ok: true, message: 'Appointment request saved successfully.' };
  } catch (error) {
    console.error('AQ appointment save exception:', error);
    return { ok: false, message: error.message || 'Unknown database error' };
  }
}
