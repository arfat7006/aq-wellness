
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
  loadHomepageServices();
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

function safeServiceImage(value) {
  const raw = String(value || '').trim();
  if (!raw || /[\\\u0000-\u001f]/.test(raw)) return '';
  if (/^https:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      return url.protocol === 'https:' ? url.href : '';
    } catch (_) { return ''; }
  }
  // Only allow normal site asset paths; reject protocol-relative and traversal paths.
  if (/^(?:images|assets)\/[a-z0-9_./-]+(?:\?[a-z0-9_=&%-]*)?$/i.test(raw) && !raw.split('?')[0].split('/').includes('..')) return raw;
  return '';
}

function serviceKey(value) {
  return String(value || '').toLowerCase().trim().replace(/\.html?$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function setServiceImage(container, title, imageUrl) {
  if (!container) return;
  const image = safeServiceImage(imageUrl);
  container.replaceChildren();
  if (image) {
    const img = document.createElement('img');
    img.src = image;
    img.alt = `${title} service`;
    img.loading = 'lazy';
    img.onerror = () => { img.remove(); container.textContent = title; };
    container.append(img);
  } else {
    container.textContent = title;
  }
}

function applyServiceRecord(record, grid) {
  const title = String(record.title || '').trim();
  const slug = String(record.slug || '').trim();
  if (!title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) return;
  const content = record.content && typeof record.content === 'object' ? record.content : {};
  const description = String(content.summary || content.body || '').trim();
  const keys = new Set([serviceKey(slug), serviceKey(title)]);
  let card = [...grid.querySelectorAll('.tile')].find(item => {
    const href = item.querySelector('.text-link')?.getAttribute('href') || '';
    const currentTitle = item.querySelector('h3')?.textContent || '';
    return keys.has(serviceKey(href.split('/').pop())) || keys.has(serviceKey(currentTitle));
  });
  if (!card) {
    card = document.createElement('article');
    card.className = 'tile';
    const image = document.createElement('div');
    image.className = 'tile-img';
    const body = document.createElement('div');
    body.className = 'tile-body';
    const heading = document.createElement('h3');
    const paragraph = document.createElement('p');
    const link = document.createElement('a');
    link.className = 'text-link';
    link.href = `services/${slug}.html`;
    link.textContent = 'VIEW SERVICE →';
    body.append(heading, paragraph, link);
    card.append(image, body);
    grid.append(card);
  }
  const heading = card.querySelector('h3');
  const paragraph = card.querySelector('.tile-body p');
  const image = card.querySelector('.tile-img');
  if (heading) heading.textContent = title;
  if (paragraph && description) paragraph.textContent = description;
  if (image) {
    image.setAttribute('aria-label', `${title} service image`);
    setServiceImage(image, title, content.image);
  }
}

async function loadHomepageServices() {
  const grid = $('#service-grid');
  if (!grid) return;
  try {
    const client = getAQSupabaseClient();
    if (!client) return;
    const { data, error } = await client.from('aq_site_content')
      .select('content_type,slug,title,status,sort_order,content')
      .eq('content_type', 'service')
      .eq('status', 'published')
      .order('sort_order', { ascending: true });
    if (error) throw error;
    (data || []).forEach(record => applyServiceRecord(record, grid));
  } catch (error) {
    // Static service cards remain available when Supabase cannot be reached.
    console.warn('AQ homepage services could not be loaded:', error);
  }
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
