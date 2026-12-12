// A small app for look.mjs --app and its sign-in: one page per case, served by the test itself
// (helpers.mjs httpServer(cases)). Signing in at /login keeps the user in sessionStorage, which
// only the same tab sees, and in localStorage, which the whole browser profile keeps.
// The sign-in page places its parts at fixed points, so a place on its 375 x 640 image is the
// same on any system's fonts: email @500,203, password @500,359, button @500,516, nothing @500,859.

const page = (body, title = "Cases") => `<!doctype html><html lang="en"><head><meta charset="utf-8">`
  + `<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>`
  + `<style>body{margin:0;padding:16px;font:16px/1.5 sans-serif}</style></head><body>${body}</body></html>`;

const at = (top) => `position:absolute;left:20px;top:${top}px;width:335px;height:60px;box-sizing:border-box;margin:0`;
// The stripes behind keep its image well above look.mjs's "possibly blank" size on any fonts;
// they take no presses, so a place on the background still hits the page itself.
const SIGN_IN = page(`
<div style="position:fixed;inset:0;z-index:-1;pointer-events:none;background:repeating-linear-gradient(45deg,#f2f2f2 0 8px,#fff 8px 16px)"></div>
<h1 style="position:absolute;left:20px;top:20px;margin:0">Sign in</h1>
<input id="email" type="email" placeholder="Email" style="${at(100)}">
<input id="pw" type="password" placeholder="Password" style="${at(200)}">
<button id="go" style="${at(300)}">Sign in</button>
<p id="msg" style="position:absolute;left:20px;top:400px;margin:0"></p>
<script>
document.getElementById("go").addEventListener("click", () => {
  const email = document.getElementById("email").value;
  const pw = document.getElementById("pw").value;
  if (!email) { alert("Type your email"); return; }
  if (email === "test@example.com" && pw === "test1234") {
    sessionStorage.setItem("user", email);
    localStorage.setItem("user", email);
    location.href = "/me";
  } else {
    document.getElementById("msg").textContent = "Wrong email or password";
  }
});
</script>`, "Sign in");

// How long /hold takes to answer: past the 15 s look.mjs waits for the browser to answer a call.
const HOLD_MS = 18000;

// A page only for someone signed in: in this tab (sessionStorage) or in this profile (localStorage).
const guarded = (store, body) => page(`<script>if (!${store}.getItem("user")) location.replace("/login");</script>${body}`);
const rows = (n) => Array.from({ length: n }, (_, i) => `<p>Row ${i + 1} of ${n}</p>`).join("");
// Enough on a page that its image is never near look.mjs's "possibly blank" size, on any fonts.
const FILL = rows(12);

const PAGES = {
  "/": () => page(`<h1>Home</h1>${FILL}`, "  Cases &amp; edges\n "),
  "/login": () => SIGN_IN,
  "/me": () => guarded("sessionStorage", `<h1>Me</h1><p>Signed in, in this tab</p>${FILL}`),
  "/me-local": () => guarded("localStorage", `<h1>Me, kept</h1><p>Signed in, in this browser</p>${FILL}`),
  "/tall": () => page(`<h1>Long list</h1>${rows(40)}<h2>The bottom</h2>`),
  "/alert": () => page(`<h1>Alert</h1>${FILL}<script>alert("Hello on arrival");</script>`),
  "/alerts": () => page(`<h1>Alerts</h1>${FILL}<script>for (let i = 1; i <= 3; i++) alert("Alert " + i + " of 3");</script>`),
  "/blank": () => page(""),
  "/huge": () => page(`<div style="height:9000px;background:linear-gradient(#fff,#999)">Huge</div>`),
  // A frame as tall as the window, its content scrolling inside it (40 rows of 40px).
  "/shell": () => page(`<div style="height:100vh;margin:-16px;display:flex;flex-direction:column">`
    + `<header style="padding:12px;background:#ddd">Shell header</header>`
    + `<main style="flex:1;overflow-y:auto;padding:0 16px">${rows(40)}</main>`
    + `<footer style="padding:12px;background:#333;color:#fff">Shell footer</footer></div>`),
  // A block as tall as the window, then more; and the same with the block 640px tall.
  "/hero": () => page(`<section style="height:100vh;margin:-16px -16px 0;background:#eee">Hero, 100vh</section>${rows(20)}`),
  "/hero-640": () => page(`<section style="height:640px;margin:-16px -16px 0;background:#eee">Hero, 640px</section>${rows(20)}`),
  // A request that never ends: the page never finishes loading.
  "/sse": () => page(`<h1>Stream</h1>${FILL}<script>new EventSource("/events");</script>`),
  // Addresses the app rewrites: only another path or hash route is another screen.
  "/한글": () => page(`<h1>Korean path</h1><p id="h"></p>${FILL}<script>document.getElementById("h").textContent = decodeURIComponent(location.hash);</script>`),
  "/to-korean": () => page(`<script>location.replace("/한글#/모임/첫째");</script>`),
  "/query": () => page(`<h1>Query</h1>${FILL}<script>if (!location.search) location.replace("/query?x=1");</script>`),
  "/trailing": () => page(`<h1>Trailing slash</h1>${FILL}<script>history.replaceState(null, "", "/trailing/");</script>`),
  "/trailing/": () => page(`<h1>Trailing slash</h1>${FILL}`),
  "/hashroot": () => page(`<h1>Hash root</h1>${FILL}<script>location.hash = "#/";</script>`),
  // Stops the page: its main thread never comes back.
  "/busy": () => page(`<h1>Busy</h1><script>setTimeout(() => { for (;;) {} }, 50);</script>`),
  // Signs in, in this tab, then holds back its screenshot: once look.mjs has measured it (reading
  // every element), its next frame waits on /hold, so the browser answers the screenshot late. A
  // wait on the clock would never end: the page's clock stands still while look.mjs shoots it.
  "/slow-shot": () => page(`<h1>Slow shot</h1>
<div style="height:400px;background:repeating-linear-gradient(45deg,#f2f2f2 0 8px,#fff 8px 16px)"></div>
<script>
sessionStorage.setItem("user", "test@example.com");
const all = document.querySelectorAll.bind(document);
document.querySelectorAll = (selector) => {
  if (selector === "*") requestAnimationFrame(() => { const hold = new XMLHttpRequest(); hold.open("GET", "/hold", false); hold.send(); });
  return all(selector);
};
</script>`),
};

export function cases(req, res) {
  let path;
  try { path = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { path = ""; }
  if (path === "/events") {
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.write("retry: 1000\n\n");
    return;
  }
  if (path === "/hold") {
    setTimeout(() => res.end("held"), HOLD_MS);
    return;
  }
  if (path === "/moved") {
    res.writeHead(302, { location: "/" });
    return res.end();
  }
  const make = PAGES[path];
  res.writeHead(make ? 200 : 404, { "content-type": "text/html; charset=utf-8" });
  res.end(make ? make() : page(`<h1>Not here</h1>${FILL}`));
}
