// Clips. Pages: home (#1), a theme's clips (#1/<theme>/list), saved (#saved), saved tags (#saved-tags).
const THEMES = [{ id: "t1", name: "Cooking" }, { id: "t2", name: "Travel" }];
const COLORS = { ink: "#1b1b1b", line: "#1c1c1c" };
let PAGE = "1";
let THEME = null;
let VIEW = "all";

const paneHash = () => (THEME ? `/${THEME}/list` : "");

// The address follows the page, and this one place writes it.
function setHash() {
  if (PAGE === "saved") history.replaceState(null, "", VIEW === "tags" ? "#saved-tags" : "#saved");
  else history.replaceState(null, "", "#1" + paneHash());
}

function fromHash() {
  const [page, theme] = location.hash.slice(1).split("/");
  if (page === "saved" || page === "saved-tags") {
    PAGE = "saved";
    VIEW = page === "saved-tags" ? "tags" : "all";
  } else {
    PAGE = "1";
    THEME = THEMES.some((t) => t.id === theme) ? theme : null;
  }
}

// Every press on a page tab, a theme card or a view button lands here.
document.addEventListener("click", (event) => {
  const b = event.target.closest("[data-pg], [data-theme], [data-view], [data-tags], [data-keep]");
  if (!b) return;
  if (b.dataset.pg) { PAGE = b.dataset.pg; THEME = null; }
  if (b.dataset.theme) THEME = b.dataset.theme;
  if (b.dataset.view) VIEW = b.dataset.view;
  if (b.hasAttribute("data-tags")) return openTags();
  if (b.dataset.keep) return keep(b.dataset.keep);
  setHash();
  render();
});

function render() {
  const main = document.getElementById("main");
  if (PAGE === "saved") {
    main.innerHTML = VIEW === "tags" ? tagsHtml() : savedHtml();
  } else if (THEME) {
    main.innerHTML = `<button data-pg="1">Back</button>` + clipsOf(THEME).map((clip) => `<p>${clip} <button data-keep="${clip}">Keep</button></p>`).join("");
  } else {
    main.innerHTML = THEMES.map((t) => `<button data-theme="${t.id}" style="color:${COLORS.ink}">${t.name}</button>`).join("");
  }
}

function savedHtml() {
  const saved = JSON.parse(localStorage.getItem("saved") || "[]");
  document.getElementById("empty").hidden = saved.length > 0;
  return `<button data-tags>Tags</button>` + saved.map((clip) => `<p>${clip}</p>`).join("");
}

function tagsHtml() {
  return `<button data-view="all">All saved</button><p><b>Tags</b> help you find clips again</p>`;
}

// Straight to the tags, from the Tags button.
function openTags() {
  PAGE = "saved";
  VIEW = "tags";
  history.pushState(null, "", "#saved-tags");
  render();
}

async function keep(clip) {
  const ok = await fetch("/api/keep", { method: "POST", body: clip }).then((r) => r.ok, () => false);
  toast(ok ? "Kept. Find it under Saved" : "Couldn\u2019t save. Try again");
}

const clipsOf = (theme) => (theme === "t1" ? ["Knife skills", "Stock"] : ["Packing light"]);
const toast = (text) => { document.getElementById("toast").textContent = text; };

window.addEventListener("hashchange", () => { fromHash(); render(); });
fromHash();
render();
