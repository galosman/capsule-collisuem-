// The sound settings (v2.156, Justin: "sound settings (effects, music, etc), like how loud each one is"): one line per kind
// of sound, each with a slider and an on / off speaker. Pure part = KINDS, readMix, levels; the rest draws the lines. The same
// lines sit in the menu (SOUND) and in the ⚙ panel.
export const KINDS = [
  { id: 'all', label: 'Everything', on: 'soundOn', vol: 'soundVol', start: 1 },
  { id: 'music', label: 'Music', on: 'music', vol: 'musicVol', start: 0.6 },
  { id: 'fx', label: 'Effects', on: 'fxOn', vol: 'fxVol', start: 1 },
  { id: 'rain', label: 'Rain', on: 'rainOn', vol: 'rainVol', start: 0.5 },   // v2.202 Justin: the rain was way too loud; 100% = the loudness it had before
  { id: 'voice', label: 'Voices + movies', on: 'voiceOn', vol: 'voiceVol', start: 1 }
];
const clamp = (v, or) => (v !== null && Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : or);

// Fills in what a save from before v2.156 doesn't have. Its one sound switch (`muted`) silenced effects, voices and movies.
export function readMix(settings) {
  for (const k of KINDS) {
    if (settings[k.on] === undefined) settings[k.on] = k.id === 'rain' ? settings.fxOn && settings.fxVol > 0 : k.id === 'fx' || k.id === 'voice' ? !settings.muted : true;   // the rain used to belong to the effects
    settings[k.vol] = clamp(settings[k.vol], k.start);
  }
  delete settings.muted;
  return settings;
}
// What you hear: slider position 0-1 per kind, 0 = off. `all` is on top of the others.
export function levels(settings) {
  const out = {};
  for (const k of KINDS) out[k.id] = settings[k.on] ? settings[k.vol] : 0;
  return out;
}
// The ear hears loudness roughly squared: half way on the slider should sound like half.
export const gainOf = (v) => v * v;

export function setLevel(settings, id, v) { const k = KINDS.find((q) => q.id === id); settings[k.vol] = clamp(v, k.start); settings[k.on] = settings[k.vol] > 0; }
// The speaker: off keeps the slider where it is; on after a slider at zero goes back to the usual loudness.
export function flip(settings, id) { const k = KINDS.find((q) => q.id === id); const on = !(settings[k.on] && settings[k.vol] > 0); settings[k.on] = on; if (on && settings[k.vol] <= 0) settings[k.vol] = k.start; }

const CSS = `.sndRow{display:flex;align-items:center;gap:8px;min-height:46px}
.sndRow button{flex:none;width:44px!important;min-height:44px!important;padding:0!important;font-size:17px!important;line-height:1}
.sndRow span{flex:none;width:76px;font-size:12px;font-weight:800;line-height:1.15;letter-spacing:0;text-transform:none;text-align:left}
.sndRow input{flex:1;min-width:0;height:44px;margin:0;accent-color:#3fa2ff}
.sndRow b{flex:none;width:34px;text-align:right;font-size:12px}
.sndRow.off input,.sndRow.off b{opacity:.45}
#setPanel .sndRow{flex:none;color:#e8f2ff}
html.ink #setPanel .sndRow{color:var(--ink)}`;

// onChange(id, done): done = the finger is off the slider (time to save and to play a sample).
export function initSoundRows({ settings, onChange }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const rows = [];
  const paint = () => {
    const lv = levels(settings);
    for (const { k, el, btn, bar, num } of rows) {
      const on = lv[k.id] > 0, pct = Math.round(settings[k.vol] * 100);
      el.classList.toggle('off', !on || (k.id !== 'all' && !lv.all));
      btn.textContent = on ? '🔊' : '🔇'; btn.setAttribute('aria-pressed', String(on));
      if (+bar.value !== pct) bar.value = pct;
      num.textContent = on ? pct + '%' : 'OFF';
    }
  };
  const add = (box) => {
    for (const k of KINDS) {
      const el = document.createElement('div'); el.className = 'sndRow'; el.dataset.snd = k.id;
      el.innerHTML = '<button aria-label="' + k.label + ' on or off"></button><span>' + k.label + '</span><input type="range" min="0" max="100" step="5" data-pad="2" aria-label="' + k.label + ' loudness"><b></b>';
      const [btn, , bar, num] = el.children;
      btn.addEventListener('click', (e) => { e.stopPropagation(); flip(settings, k.id); paint(); onChange(k.id, true); });
      bar.addEventListener('input', () => { setLevel(settings, k.id, bar.value / 100); paint(); onChange(k.id, false); });
      bar.addEventListener('change', () => onChange(k.id, true));
      rows.push({ k, el, btn, bar, num }); box.appendChild(el);
    }
    paint();
  };
  return { add, paint };
}
