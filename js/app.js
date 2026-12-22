// ── Entry point ──────────────────────────────────────────────
import { listQuests, state, loadSaved, convex, api, setQuestsFromConvex } from './state.js';
import { render, renderMotto } from './render.js';
import { createStatus } from './neorgon-states.js';
import { bindEvents } from './events.js';

async function init() {
  loadSaved(state);
  bindEvents();
  renderMotto();
  const status = createStatus(document.getElementById('boardStatus'), { region: document.getElementById('questGrid') });
  // The counts and the board stay blank until the hall has answered: an
  // unreachable board is not an empty one.
  await status.run(async () => {
    let quests = await listQuests();
    if (!quests || quests.length === 0) {
      const seed = await convex.mutation(api.quests.seedIfEmpty, {});
      if (seed?.ok) quests = await listQuests();
    }
    setQuestsFromConvex(quests || []);
    render();
  }, { label: 'Opening the quest board', failed: 'The quest board could not be reached' });
}

init();
