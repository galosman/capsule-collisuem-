// A recorded song as background music (music.js plays the generated themes; this plays a file instead).
// A whole song decoded at once would take about 70 MB of memory on a phone, so it is decoded in 15 second pieces,
// a little ahead of time, and the pieces are blended into each other without a gap.
//
// Adding a song: ffmpeg -i SONG -t LENGTH -af "volume=-2dB,aresample=48000" -map_metadata -1 -c:a libmp3lame -b:a 96k
//   -reservoir 0 -write_xing 0 -id3v2_version 0 assets/music/NAME.mp3
// (48 kHz, 96k, every frame stands on its own: exactly 288 bytes = 24 ms, so any run of frames can be decoded alone),
// then give a theme in music.js `track: { src, loop, gain }`. loop = the second at which the song starts over
// (whatever is left of the ending rings out underneath). `restart: true` = every time from the first bar, not from where it was left.

export const FRAME = { bytes: 288, sec: 0.024 };
export const PIECE = { frames: 625, before: 4, blend: 4, after: 4 };   // 15 s of music + the overlap around it
const AHEAD = 5;                                                       // decode the next piece this many seconds early
const pieceSec = PIECE.frames * FRAME.sec;

// Pure: which bytes hold piece k, and at which second of the song they begin.
export function pieceAt(k, bytes, loop) {
  const total = Math.floor(bytes / FRAME.bytes), last = lastPiece(loop);
  const from = Math.max(0, k * PIECE.frames - PIECE.before);
  const to = k >= last ? total : Math.min(total, (k + 1) * PIECE.frames + PIECE.blend + PIECE.after);
  return { start: from * FRAME.bytes, end: to * FRAME.bytes, at: from * FRAME.sec, last: k >= last };
}
export const lastPiece = (loop) => Math.ceil(loop / pieceSec) - 1;
export const pieceOf = (sec, loop) => Math.min(lastPiece(loop), Math.floor(sec / pieceSec));

const files = new Map();   // src -> Promise<ArrayBuffer>
const places = new Map();  // src -> second it was left at, so a fight doesn't send you back to the first bar
export const load = (src) => {
  if (!files.has(src)) files.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error('music ' + r.status); return r.arrayBuffer(); }).catch((e) => { files.delete(src); throw e; }));
  return files.get(src);
};

// Plays `track` into `out`. tick() keeps it going (call it often); onFail runs once if the file can't be played.
export function startTrack(ctx, out, track, onFail) {
  const live = new Set(), loop = track.loop;
  let data = null, stopped = false, busy = false;
  let zero = null;                           // context time at which second 0 of this round of the song falls
  let next = 0, fresh = true, from = track.restart ? 0 : places.get(track.src) || 0;
  const fail = () => { if (!stopped) { stopped = true; onFail(); } };
  let asked = false;                         // the file is only fetched once the music is really on

  const where = () => (zero === null ? from : (((ctx.currentTime - zero) % loop) + loop) % loop);

  function play(buf, p, k) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime + 0.05, blend = PIECE.blend * FRAME.sec;
    let begin = k * pieceSec, soft = blend;
    if (fresh) { begin = from; soft = from > 0 ? 1.2 : 0.02; zero = now - from; fresh = false; }
    const t = Math.max(now, zero + begin), skip = t - zero - p.at;
    src.buffer = buf; src.connect(g).connect(out);
    if (skip < buf.duration) {
      const v0 = k === 0 && soft === blend ? 1 : 0;
      g.gain.value = v0;                     // also before t: rounding can let the first sample through early, a loud click
      g.gain.setValueAtTime(v0, t); g.gain.linearRampToValueAtTime(1, t + soft);
      if (!p.last) { const e = zero + (k + 1) * pieceSec; if (e > t + soft) g.gain.setValueAtTime(1, e); g.gain.linearRampToValueAtTime(0, Math.max(e, t + soft) + blend); }
      live.add(src); src.onended = () => { live.delete(src); g.disconnect(); };
      src.start(t, Math.max(0, skip));
      if (!p.last) src.stop(Math.max(zero + (k + 1) * pieceSec, t + soft) + blend + 0.01);
    }
    if (p.last) { zero += loop; next = 0; } else next = k + 1;
  }

  function tick() {
    if (!asked) { asked = true; load(track.src).then((d) => { data = d; }).catch(fail); }
    if (stopped || busy || !data) return;
    // back after a long silence (music off, phone locked): go on from where the song was left
    if (!fresh && ctx.currentTime > zero + next * pieceSec + 1) { from = next * pieceSec; fresh = true; }
    if (!fresh && zero + next * pieceSec - ctx.currentTime > AHEAD) return;
    const k = fresh ? pieceOf(from, loop) : next, p = pieceAt(k, data.byteLength, loop);
    busy = true;
    ctx.decodeAudioData(data.slice(p.start, p.end)).then((buf) => { busy = false; if (!stopped) play(buf, p, k); }).catch(fail);
  }

  function stop(after = 0) {
    if (stopped) return;
    places.set(track.src, where()); stopped = true;
    for (const s of live) { try { s.stop(ctx.currentTime + after); } catch (e) { /* already over */ } }
  }
  return { tick, stop, where, playing: () => live.size };
}
