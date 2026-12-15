// Shared by the organizer dashboard and the review page: the Supabase client,
// email sign-in, and small display helpers. (Submit a Paper predates this file
// and keeps its own copies in app.js.)
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { wireSignIn, wireSignOut } from './signin.js';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
export const $ = id => document.getElementById(id);

export function show(id, on = true) { $(id).hidden = !on; }

// Manual PDFs, built from the manual source in Dropbox. [label, file, private]: the reviewer
// manuals are public files in manuals/ (build.py --portal copies them there); the organizer
// and admin manuals are in the private 'manuals' bucket (014_private_manuals.sql decides who
// can open each) and open through a short-lived link, like the paper PDFs.
export const MANUALS = {
  tradeOrg: ['Trade organizer', 'organizer_trade', true], theoryOrg: ['Theory organizer', 'organizer_theory', true],
  admin: ['Meeting admin', 'admin', true],
  tradeRev: ['Trade reviewer', 'reviewer_trade'], theoryRev: ['Theory reviewer', 'reviewer_theory'],
};
const manualLink = ([label, file, priv], text = label) => priv
  ? `<a href="#" data-manual="${file}_portalManual.pdf">${esc(text)}</a>`
  : `<a href="manuals/${file}_portalManual.pdf" target="_blank" rel="noopener">${esc(text)}</a>`;
export function showManuals(list, single) {
  $('manuals').innerHTML = list.length === 1 ? manualLink(list[0], single || `${list[0][0]} manual (PDF)`)
    : list.length ? `Manuals (PDF): ${list.map(m => manualLink(m)).join(' · ')}` : '';
  show('manuals', list.length > 0);
  for (const a of $('manuals').querySelectorAll('[data-manual]')) a.addEventListener('click', async e => {
    e.preventDefault();
    const { data, error } = await sb.storage.from('manuals').createSignedUrl(a.dataset.manual, 300);
    if (error) say('notice', `Couldn't open the manual: ${error.message}. Please tell James (jlake7@utk.edu).`, 'bad');
    else window.open(data.signedUrl, '_blank', 'noopener');
  });
}

export function say(id, text, kind) {
  const el = $(id);
  el.textContent = text;
  el.className = 'msg ' + kind;
  el.hidden = !text;
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const fmtDate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const fmtStamp = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const fmtDeadline = t => new Date(t).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York', timeZoneName: 'short' });

export const SCALE = {
  6: 'Excellent paper of general interest; definitely should be on the program',
  5: 'Good paper; should be on the program',
  4: 'Competent paper; should be on the program if there is room',
  3: 'Of interest only to those working in the area; on the program if there is space',
  2: 'Marginal paper; on the program only if there is room',
  1: 'Should not be on the program',
};

export const STATUS = {
  submitted:    ['Received', 'info'],
  under_review: ['Under review', 'info'],
  accepted:     ['Accepted', 'ok'],
  waitlisted:   ['Waitlisted', 'warn'],
  declined:     ['Not accepted', 'bad'],
  withdrawn:    ['Withdrawn', 'bad'],
};

// Paper numbers count within each program (009): IT = International Trade, ET = Economic Theory.
export const paperId = s => (s.program === 'Theory' ? 'ET' : 'IT') + s.paper_no;
// Author lines under a paper title: the presenter and their school, then a lighter
// "with …" line listing coauthors with their schools (left out for a solo paper).
export const authorLines = s => {
  const co = (s.coauthors || []).map(c => esc(c.name) + (c.affiliation ? ` (${esc(c.affiliation)})` : '')).join(' · ');
  return `<div class="small">${esc(s.presenter_name)}${s.presenter_affiliation ? ` · ${esc(s.presenter_affiliation)}` : ''}</div>` +
    (co ? `<div class="small muted">with ${co}</div>` : '');
};
export const people = s => [s.presenter_name, ...(s.coauthors || []).map(c => c.name)].join(', ');

// Opens a private PDF through a short-lived link.
export async function openPdf(path, msgId) {
  const { data, error } = await sb.storage.from('papers').createSignedUrl(path, 300);
  if (error) say(msgId, `Couldn't open the PDF: ${error.message}`, 'bad');
  else window.open(data.signedUrl, '_blank', 'noopener');
}

// Wires the standard sign-in form and sign-out link (see signin.js), and calls
// onUser(user or null) whenever the signed-in person changes.
export function setupAuth(onUser) {
  wireSignIn(sb, say);
  wireSignOut(sb);

  let current;
  sb.auth.onAuthStateChange((_event, session) => {
    const user = session?.user || null;
    if (location.href.endsWith('#')) history.replaceState(null, '', location.pathname + location.search);
    if ((user?.id || null) === current) return;
    current = user?.id || null;
    show('userbar', !!user);
    if (user) $('user-email').textContent = user.email;
    setTimeout(() => onUser(user), 0);
  });
}
