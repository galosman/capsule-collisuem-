// A whole story in one go (v2.242, Justin 2026-12-30: "make it I can play sera's story from start to finish"). Pure, no DOM.
// The parts stay what they are, missions of their own (campaign.js); a run only knows their order and where you are in it. When the
// part you are at ends, however you got into it, the next one follows. Saved as `run` in campaignSave.js: { at: part | null, over }.
//   Another part = its mission id in `parts`. An id that has no mission (any more) or isn't open to this player is skipped.
//   A part begun by a run carries the flag `run`, so a scene line can fit what came right before it: `when: 'run'` / `until: 'run'`.
export const RUN = {
  name: 'Seraphina’s Story', short: 'SERA’S STORY', end: 'From a shared wall in The Square to a whole city shouting her name.',
  parts: ['seraphina', 'seraRoad', 'rafiRoad', 'southJob', 'southCheer', 'beakHunt']   // beakHunt already ends with the press conference
};

export function createStoryRun(save, isOpen, def = RUN) {
  const open = () => def.parts.filter(isOpen);
  // The saved part, or the next one behind it if that mission is gone.
  const at = () => { const i = def.parts.indexOf(save.run.at); return i < 0 ? null : def.parts.slice(i).find(isOpen) || null; };
  const after = (id) => def.parts.slice(def.parts.indexOf(id) + 1).find(isOpen) || null;
  const begin = (id) => { save.replay(id); save.set(id, 'run'); save.setRun({ at: id, over: false }); };
  return {
    def, at,
    get parts() { return open(); }, get ready() { return open().length > 1; }, get over() { return save.run.over; },
    number: (id) => open().indexOf(id) + 1,
    passed: (id) => save.run.over || (!!at() && def.parts.indexOf(id) < def.parts.indexOf(at())),
    // Picked in the list: the part you are at goes on, any other one starts from its beginning.
    pick(id, fresh = false) { if (fresh || id !== at()) begin(id); return id; },
    // A mission has ended: null = it has nothing to do with the run, else what comes next (saved at once, before any card is up).
    finished(id) {
      if (id !== at()) return null;
      const next = after(id), info = { n: open().indexOf(id) + 1, of: open().length, next };
      if (next) begin(next); else save.setRun({ at: null, over: true });
      return info;
    }
  };
}
