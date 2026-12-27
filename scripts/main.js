import { guide } from "./guide.js";

const ID = "floodgate-last-ferry-free";
let busy = false;

// Everything this module makes carries a flag, so a second click finds it instead of making a copy.
const made = (collection) => collection.find((doc) => doc.getFlag(ID, "dryCrossing"));

async function addCrossing() {
  if (busy || !game.user.isGM) return;
  busy = true;
  try {
    const flags = { [ID]: { dryCrossing: true } };

    const journal = made(game.journal) ?? await foundry.documents.JournalEntry.create({
      name: "The Last Ferry: Dry Crossing",
      flags,
      pages: guide.map((page, i) => ({
        name: page.name,
        type: "text",
        sort: (i + 1) * 100000,
        text: { content: page.html, format: CONST.JOURNAL_ENTRY_PAGE_FORMATS.HTML }
      }))
    });

    const scene = made(game.scenes) ?? await foundry.documents.Scene.create({
      name: "Dry Crossing",
      width: 3200,
      height: 2000,
      padding: 0,
      grid: { type: CONST.GRID_TYPES.SQUARE, size: 100, distance: 5, units: "ft" },
      tokenVision: false,
      levels: [{ name: "Crossing", background: { src: `modules/${ID}/maps/dry.jpg` } }],
      journal: journal.id,
      flags
    });

    // The guide may be new while the scene is old, so point the scene's notes at it again.
    if (scene.journal?.id !== journal.id) await scene.update({ journal: journal.id });
    await scene.view();
    journal.sheet.render(true);
  } catch (err) {
    console.error(`${ID} |`, err);
    ui.notifications.error(`The Last Ferry: ${err.message}`);
  } finally {
    busy = false;
  }
}

Hooks.on("renderSceneDirectory", (app, element) => {
  if (!game.user.isGM || element.querySelector(`.${ID}`)) return;
  const row = document.createElement("div");
  row.className = `header-actions action-buttons flexrow ${ID}`;
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = '<i class="fa-solid fa-ferry" inert></i> <span>Add The Last Ferry</span>';
  button.dataset.tooltip = "Adds the Dry Crossing scene and its guide, or opens them if you already have them";
  button.addEventListener("click", addCrossing);
  row.append(button);
  element.querySelector(".directory-header .header-actions")?.after(row);
});
