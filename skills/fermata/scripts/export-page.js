/*
 * fermata export, inside the spec page. export.mjs reads this file and runs it in the page it has
 * opened (index.html#S-01 or #S-01/state, as a person would open it), once the runtime has drawn
 * the screen and placed its badges. It defines fermataExport(options), which returns what the page
 * shows, for export.mjs to write out:
 *   svg:    the device as an SVG of shapes and text, read from where the browser drew each box and
 *           each line of text and from the styles it computed, never from the class names alone,
 *           since a wireframe lays itself out with inline styles. Figma and Penpot take shapes and
 *           text, not foreignObject or HTML, so nothing else goes in.
 *   device: the device as HTML for the PDF, with the values a script put in the controls written
 *           into their attributes (copied markup carries attributes only), and a span round the
 *           letters the page shades, a sample value's.
 *   head, table: the spec beside the device, as HTML: its table apart, in `table`; the rest, the
 *           screen's own block (its purpose, conditions, ways in and own outcomes), in `head`.
 * What the user may write on the page (changed texts, answers, numbers to add) and the page's own
 * buttons, picks, tint of the part being read and talk box stay out: a question shows its choices with none picked and no line to write an answer in. The
 * page's marks stay, as it draws them: a number dashed while its part's row isn't whole, a "?" on
 * a number or an id while a question has no answer (the copy's browser has none).
 * A classic script, run as it is: the runtime never changes for it.
 */
function fermataExport(options) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  // Native checkboxes and radios are drawn by the browser, not by CSS: its colors.
  const ACCENT = "#0075ff";
  const NATIVE_LINE = "#767676";
  // What an inline SVG icon may hold in the picture (see scrub).
  const ICON_TAGS = new Set(["g", "path", "circle", "ellipse", "line", "polyline", "polygon", "rect", "text", "tspan",
    "title", "desc", "defs", "symbol", "use", "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "marker"]);
  // A value that names an address: javascript: and the like, or url() of anything but a part of the
  // icon (url(#g)). Spaces and control characters inside it are read as a browser reads them: gone;
  // a backslash (a CSS escape, which could spell either) makes it one too.
  // eslint-disable-next-line no-control-regex
  const unsafeValue = (value) => /(?:java|vb)script:|data:|\\/i.test(String(value).replace(/[\s\u0000-\u001f]+/g, ""))
    || Array.from(String(value).matchAll(/url\(\s*(['"]?)\s*([^'")\s]*)/gi)).some((m) => !m[2].startsWith("#"));

  const frame = document.querySelector(".fm-device");
  // The page shows on screen only what the state picked has (markStates); the picture numbers all
  // that shows on the wireframe, and the PDF has all of the spec.
  for (const el of document.querySelectorAll(".is-state-off")) el.classList.remove("is-state-off");
  const result = { lang: document.documentElement.lang || "" };
  if (options.svg && frame) result.svg = toSvg(frame, options);
  if (options.html) Object.assign(result, toHtml(frame));
  if (options.styles) {
    result.styles = Array.from(document.querySelectorAll('link[rel~="stylesheet"], style'), (el) =>
      (el.localName === "link" ? { href: el.href } : { text: el.textContent }));
  }
  return result;

  // ---------- HTML for the PDF ----------

  function toHtml(device) {
    const out = { device: null, head: null, table: null };
    if (device) out.device = copyOf(device).outerHTML;
    const spec = document.querySelector(".fm-spec");
    if (spec) {
      const copy = copyOf(spec);
      const table = copy.querySelector(":scope > .fm-table");
      if (table) {
        out.table = table.outerHTML;
        table.remove();
      }
      out.head = copy.outerHTML;
    }
    return out;
  }

  // A deep copy, ready to be written out as markup.
  function copyOf(el) {
    const copy = el.cloneNode(true);
    // A sample value's shading is in the page's highlights (fermata.js, paintSamples), which markup
    // doesn't carry: a span of the same name round each of their ranges, shaded by export.mjs's
    // stylesheet. The two trees hold their texts in the same order.
    const textsIn = (root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const list = [];
      while (walker.nextNode()) list.push(walker.currentNode);
      return list;
    };
    const copied = textsIn(copy);
    const twins = new Map(textsIn(el).map((node, i) => [node, copied[i]]));
    for (const name of ["fm-sample", "fm-sample-invert"]) {
      // A text's last range first, so the others' places in it stay as they are.
      for (const range of Array.from(CSS.highlights?.get(name) || []).reverse()) {
        const text = twins.get(range.startContainer);
        if (!text) continue;
        text.splitText(range.endOffset);
        const letters = text.splitText(range.startOffset);
        const span = document.createElement("span");
        span.className = name;
        letters.replaceWith(span);
        span.append(letters);
      }
    }
    // What a script set on a control lives in its properties, which markup doesn't carry either:
    // into the attributes. The two trees list their controls in the same order.
    const from = el.querySelectorAll("input, textarea, option");
    const to = copy.querySelectorAll("input, textarea, option");
    from.forEach((a, i) => {
      const b = to[i];
      if (a.localName === "option") b.toggleAttribute("selected", a.selected);
      else if (a.localName === "textarea") b.textContent = a.value;
      else if (a.type === "checkbox" || a.type === "radio") b.toggleAttribute("checked", a.checked);
      else if (a.type !== "file") b.setAttribute("value", a.value);
    });
    // The PDF's page is in another folder: an image's address as the browser resolved it.
    const images = el.querySelectorAll("img[src]");
    copy.querySelectorAll("img[src]").forEach((img, i) => img.setAttribute("src", images[i].src));
    // A text the user changed shows the spec's text again (the runtime keeps it in the title).
    for (const text of copy.querySelectorAll(".fm-edit.is-noted")) {
      if (text.hasAttribute("title")) text.textContent = text.getAttribute("title");
    }
    for (const gone of copy.querySelectorAll(".fm-undo, .fm-reply, .fm-toast, .fm-live, .fm-views, .fm-states, .fm-bar, .fm-tip, .fm-news, .fm-hover, .fm-reads, .fm-picks, .fm-island-grip, .fm-ver-bar, .fm-ver-pick, .fm-ver-menu, .fm-replay-menu, .fm-diff-btn, .fm-unsure-bar, .fm-del-more, .fm-key, script")) gone.remove();
    // A line's full stop, which the page hides on screen in a span of its own: text again, as the
    // line was written, so paper sets it as before.
    for (const stop of copy.querySelectorAll(".fm-stop")) stop.replaceWith(stop.textContent);
    copy.normalize();
    // A question with no choices had only the line to write an answer in.
    for (const group of copy.querySelectorAll(".fm-choices:empty")) group.remove();
    for (const node of [copy, ...copy.querySelectorAll("*")]) {
      for (const attr of Array.from(node.attributes)) {
        if (/^on/i.test(attr.name) || attr.name === "contenteditable" || attr.name === "spellcheck" || attr.name === "aria-pressed") node.removeAttribute(attr.name);
      }
      node.classList.remove("is-noted", "is-sent", "is-hot", "is-picked", "is-reading", "is-folded", "is-unfolded", "is-state-off");
      if (node.classList.contains("fm-edit")) node.removeAttribute("title");
    }
    return copy;
  }

  // ---------- SVG ----------

  function toSvg(device, opts) {
    const MARGIN = opts.margin;
    const at = device.getBoundingClientRect();
    // The picture: the device and a margin round it, as Look's image has, grown to hold a badge
    // or a mark that reaches past it (a badge's "?" past its top right).
    const bounds = { left: at.left - MARGIN, top: at.top - MARGIN, right: at.right + MARGIN, bottom: at.bottom + MARGIN };
    for (const el of device.querySelectorAll(".fm-badge:not(.is-new), .fm-outline")) {
      if (!el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      const reach = el.classList.contains("is-open") ? 10 : 4;
      bounds.left = Math.min(bounds.left, r.left - 4);
      bounds.top = Math.min(bounds.top, r.top - reach);
      bounds.right = Math.max(bounds.right, r.right + reach);
      bounds.bottom = Math.max(bounds.bottom, r.bottom + 4);
    }
    const ox = Math.floor(bounds.left);
    const oy = Math.floor(bounds.top);
    const width = Math.ceil(bounds.right) - ox;
    const height = Math.ceil(bounds.bottom) - oy;
    const X = (v) => num(v - ox);
    const Y = (v) => num(v - oy);

    const defs = [];
    let clips = 0;
    const partCount = new Map();
    const canvas = document.createElement("canvas").getContext("2d");
    const metrics = new Map();

    const groups = { device: sink(), screen: sink(), marks: sink(), numbers: sink() };

    // The frame, and what CSS draws on it (a phone's speaker slot).
    const deviceStyle = getComputedStyle(device);
    paintBox(groups.device, at, deviceStyle);
    pseudo(device, "::before", at, deviceStyle, groups.device);
    pseudo(device, "::after", at, deviceStyle, groups.device);

    for (const child of device.children) {
      if (child.classList.contains("fm-screen")) {
        // The page lets a wireframe that is too wide or too long run past the frame; the picture
        // cuts it at the frame's inside edge.
        const over = device.scrollWidth > device.clientWidth + 0.5 || device.scrollHeight > device.clientHeight + 0.5;
        const clip = over ? clipFor(paddingBox(at, deviceStyle), innerRadii(at, deviceStyle)) : null;
        groups.screen.clip = clip;
        walk(child, groups.screen, true);
      } else if (child.classList.contains("fm-badges")) {
        // The page's marks: a box round a part not in the app yet, and the numbers on top, each
        // as the page draws it (dashed while its part's row isn't whole, a "?" on it while a
        // question has no answer).
        for (const box of child.querySelectorAll(".fm-outline")) {
          if (!box.getClientRects().length) continue;
          paintBox(groups.marks, box.getBoundingClientRect(), getComputedStyle(box));
        }
        for (const badge of child.querySelectorAll(".fm-badge:not(.is-new)")) {
          if (!badge.getClientRects().length) continue;
          const n = badge.textContent.trim();
          groups.numbers.open("g", { id: uniqueId(`number-${n}`) });
          walk(badge, groups.numbers, false, true);
          groups.numbers.close("g");
        }
      }
      // The toast, the running app (App) and anything else of the page's own stay out.
    }

    const lines = [
      `<svg xmlns="${SVG_NS}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      `  <title>${esc(opts.title)}</title>`,
    ];
    if (defs.length) lines.push("  <defs>", ...defs.map((line) => `    ${line}`), "  </defs>");
    const page = parseColor(getComputedStyle(document.body).backgroundColor);
    if (page && page.a > 0) lines.push(`  <rect id="background" width="${width}" height="${height}"${fillOf(page)}/>`);
    const group = (id, s, attrs = {}) => {
      const head = `  <g${attrString({ id, ...attrs })}`;
      if (!s.lines.length) lines.push(`${head}/>`);
      else lines.push(`${head}>`, ...s.lines, "  </g>");
    };
    group("device", groups.device);
    group("screen", groups.screen, groups.screen.clip ? { "clip-path": `url(#${groups.screen.clip})` } : {});
    group("marks", groups.marks);
    group("numbers", groups.numbers);
    lines.push("</svg>", "");
    return lines.join("\n");

    // ----- the tree -----

    // An element, then what it holds, in the order the browser paints them (near enough: the
    // positioned ones after the rest, by z-index). A numbered part is a group named part-N
    // (part-N.2 for the second shown, as a walk names it), so a design tool lists it by name.
    function walk(el, out, inScreen, bare) {
      const cs = getComputedStyle(el);
      if (cs.display === "none") return;
      if (cs.display === "contents") { children(el, out, inScreen); return; }
      const opacity = parseFloat(cs.opacity);
      if (!(opacity > 0)) return;
      const tag = el.localName;
      let opened = 0;
      const n = inScreen && !bare ? el.getAttribute("data-n") : null;
      if (n != null) {
        const k = (partCount.get(n) || 0) + 1;
        partCount.set(n, k);
        out.open("g", { id: uniqueId(k > 1 ? `part-${n}.${k}` : `part-${n}`) });
        opened++;
      }
      if (opacity < 1) { out.open("g", { opacity: num(opacity) }); opened++; }
      const shown = cs.visibility === "visible";
      const rect = el.getBoundingClientRect();
      if (shown) {
        if (cs.display === "inline") for (const r of el.getClientRects()) paintBox(out, r, cs);
        else paintBox(out, rect, cs);
      }
      if (tag === "svg") {
        if (shown) icon(el, cs, rect, out);
      } else if (/^(img|video|canvas|iframe|object|embed|picture)$/.test(tag)) {
        if (shown) placeholder(el, contentBox(rect, cs), out);
      } else {
        if (shown && /^(input|select|textarea)$/.test(tag)) control(el, cs, rect, out);
        pseudo(el, "::before", rect, cs, out);
        const overflows = (cs.overflowX !== "visible" || cs.overflowY !== "visible")
          && (el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 0.5);
        if (overflows && !/^(input|select|textarea)$/.test(tag)) {
          out.open("g", { "clip-path": `url(#${clipFor(paddingBox(rect, cs), innerRadii(rect, cs))})` });
          opened++;
        }
        if (!/^(input|select|textarea)$/.test(tag)) children(el, out, inScreen);
        if (overflows && !/^(input|select|textarea)$/.test(tag)) { out.close("g"); opened--; }
        pseudo(el, "::after", rect, cs, out);
      }
      while (opened-- > 0) out.close("g");
    }

    function children(el, out, inScreen) {
      const later = [];
      for (const kid of el.childNodes) {
        if (kid.nodeType === 3) { text(kid, out); continue; }
        if (kid.nodeType !== 1) continue;
        const kcs = getComputedStyle(kid);
        if (kcs.position !== "static") later.push({ kid, z: kcs.zIndex === "auto" ? 0 : Number(kcs.zIndex) || 0 });
        else walk(kid, out, inScreen);
      }
      later.sort((a, b) => a.z - b.z); // stable: same z in the tree's order
      for (const { kid } of later) walk(kid, out, inScreen);
    }

    // ----- boxes -----

    // A box's shadow (an outline drawn as one, without blur), background and border. A border of
    // one width and style all round is the box's own stroke; the same color in other widths, a
    // ring; a border on some sides only (a list row's rule), a line for each.
    function paintBox(out, r, cs) {
      if (!(r.width > 0 && r.height > 0)) return;
      const radii = radiiOf(cs, r.width, r.height);
      for (const s of shadowsOf(cs.boxShadow)) {
        const grow = s.spread;
        shape(out, r.left + s.x - grow, r.top + s.y - grow, r.width + 2 * grow, r.height + 2 * grow,
          radii.map(([a, b]) => [a > 0 ? a + grow : 0, b > 0 ? b + grow : 0]), fillOf(s.color));
      }
      const bg = parseColor(cs.backgroundColor);
      const fill = bg && bg.a > 0 ? fillOf(bg) : "";
      const sides = ["Top", "Right", "Bottom", "Left"].map((side) => {
        const w = parseFloat(cs[`border${side}Width`]) || 0;
        const style = cs[`border${side}Style`];
        const color = parseColor(cs[`border${side}Color`]);
        return { w, style, color, on: w > 0 && style !== "none" && style !== "hidden" && Boolean(color) && color.a > 0 };
      });
      const on = sides.filter((s) => s.on);
      const alike = (a, b) => a.style === b.style && a.color.hex === b.color.hex && a.color.a === b.color.a;
      if (on.length === 4 && on.every((s) => alike(s, on[0]) && Math.abs(s.w - on[0].w) < 0.01)) {
        const w = on[0].w;
        shape(out, r.left + w / 2, r.top + w / 2, r.width - w, r.height - w,
          radii.map(([a, b]) => [Math.max(0, a - w / 2), Math.max(0, b - w / 2)]),
          `${fill || ' fill="none"'}${strokeOf(on[0].color, w, on[0].style)}`);
        return;
      }
      if (on.length === 4 && on.every((s) => alike(s, on[0]) && /^(solid|double|groove|ridge|inset|outset)$/.test(s.style))) {
        // Widths that differ (a desktop's thick top): the ring between the outer edge and the inner.
        const inner = paddingBox(r, cs);
        const d = roundRect(r.left, r.top, r.width, r.height, radii)
          + roundRect(inner.left, inner.top, inner.width, inner.height, innerRadii(r, cs));
        if (fill) shape(out, inner.left, inner.top, inner.width, inner.height, innerRadii(r, cs), fill);
        out.leaf("path", { d, "fill-rule": "evenodd" }, null, fillOf(on[0].color));
        return;
      }
      if (fill) shape(out, r.left, r.top, r.width, r.height, radii, fill);
      const [top, right, bottom, left] = sides;
      const line = (s, x1, y1, x2, y2) => out.leaf("line", { x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2) }, null, strokeOf(s.color, s.w, s.style));
      if (top.on) line(top, r.left, r.top + top.w / 2, r.right, r.top + top.w / 2);
      if (right.on) line(right, r.right - right.w / 2, r.top, r.right - right.w / 2, r.bottom);
      if (bottom.on) line(bottom, r.left, r.bottom - bottom.w / 2, r.right, r.bottom - bottom.w / 2);
      if (left.on) line(left, r.left + left.w / 2, r.top, r.left + left.w / 2, r.bottom);
    }

    // A rectangle with rounded corners as the simplest shape that draws it: a circle, a rect, or
    // a path when its corners differ.
    function shape(out, x, y, w, h, radii, paint) {
      if (!(w > 0 && h > 0)) return;
      const [rx, ry] = radii[0];
      const same = radii.every(([a, b]) => Math.abs(a - rx) < 0.01 && Math.abs(b - ry) < 0.01);
      if (same && Math.abs(w - h) < 0.01 && Math.abs(rx - ry) < 0.01 && rx >= w / 2 - 0.01) {
        out.leaf("circle", { cx: X(x + w / 2), cy: Y(y + h / 2), r: num(w / 2) }, null, paint);
      } else if (same) {
        out.leaf("rect", {
          x: X(x), y: Y(y), width: num(w), height: num(h),
          rx: rx > 0 ? num(rx) : null, ry: ry > 0 && Math.abs(ry - rx) >= 0.01 ? num(ry) : null,
        }, null, paint);
      } else {
        out.leaf("path", { d: roundRect(x, y, w, h, radii) }, null, paint);
      }
    }

    function roundRect(x, y, w, h, radii) {
      const [[tlx, tly], [trx, tr_y], [brx, bry], [blx, bly]] = radii;
      const arc = (rx, ry, ex, ey) => (rx > 0 && ry > 0 ? `A${num(rx)} ${num(ry)} 0 0 1 ${X(ex)} ${Y(ey)}` : `L${X(ex)} ${Y(ey)}`);
      return `M${X(x + tlx)} ${Y(y)}H${X(x + w - trx)}${arc(trx, tr_y, x + w, y + tr_y)}`
        + `V${Y(y + h - bry)}${arc(brx, bry, x + w - brx, y + h)}`
        + `H${X(x + blx)}${arc(blx, bly, x, y + h - bly)}`
        + `V${Y(y + tly)}${arc(tlx, tly, x + tlx, y)}Z`;
    }

    // The corners' radii [x, y], top-left first, as CSS scales them down when they overlap.
    function radiiOf(cs, w, h) {
      const corner = (value) => {
        const [a, b = a] = String(value).split(/\s+/);
        const len = (s, base) => (s.endsWith("%") ? (parseFloat(s) / 100) * base : parseFloat(s) || 0);
        return [len(a, w), len(b, h)];
      };
      const r = ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"].map((p) => corner(cs[p]));
      const ratio = (side, sum) => (sum > side ? side / sum : 1);
      const f = Math.min(ratio(w, r[0][0] + r[1][0]), ratio(w, r[3][0] + r[2][0]), ratio(h, r[0][1] + r[3][1]), ratio(h, r[1][1] + r[2][1]));
      return r.map(([a, b]) => [a * f, b * f]);
    }

    function widths(cs) {
      return ["Top", "Right", "Bottom", "Left"].map((side) => (cs[`border${side}Style`] === "none" ? 0 : parseFloat(cs[`border${side}Width`]) || 0));
    }

    function innerRadii(r, cs) {
      const [t, rt, b, l] = widths(cs);
      const [tl, tr, br, bl] = radiiOf(cs, r.width, r.height);
      return [[tl[0] - l, tl[1] - t], [tr[0] - rt, tr[1] - t], [br[0] - rt, br[1] - b], [bl[0] - l, bl[1] - b]]
        .map(([a, c]) => (a > 0 && c > 0 ? [a, c] : [0, 0]));
    }

    function paddingBox(r, cs) {
      const [t, rt, b, l] = widths(cs);
      return { left: r.left + l, top: r.top + t, width: r.width - l - rt, height: r.height - t - b, right: r.right - rt, bottom: r.bottom - b };
    }

    function contentBox(r, cs) {
      const p = paddingBox(r, cs);
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;
      const pt = parseFloat(cs.paddingTop) || 0;
      const pb = parseFloat(cs.paddingBottom) || 0;
      return { left: p.left + pl, top: p.top + pt, width: p.width - pl - pr, height: p.height - pt - pb, right: p.right - pr, bottom: p.bottom - pb };
    }

    // A shadow with neither blur nor inset is a ring or a block of color, which a shape draws;
    // a blurred one isn't drawn.
    function shadowsOf(value) {
      if (!value || value === "none") return [];
      const list = [];
      for (const m of value.matchAll(/(rgba?\([^)]*\)|#[0-9a-f]{3,8}|[a-z]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?(?:\s+(-?[\d.]+)px)?(\s+inset)?/gi)) {
        const color = parseColor(m[1]);
        const blur = parseFloat(m[4] || "0");
        if (!color || color.a === 0 || blur > 0 || m[6]) continue;
        list.push({ color, x: parseFloat(m[2]), y: parseFloat(m[3]), spread: parseFloat(m[5] || "0") });
      }
      return list.reverse(); // the first shadow is on top
    }

    // What CSS draws with ::before or ::after, when it is a box of a given size: in the flow at
    // the start or end of the element, or placed against the element (a toggle's knob).
    function pseudo(el, which, r, cs, out) {
      const ps = getComputedStyle(el, which);
      if (!ps.content || ps.content === "none" || ps.content === "normal" || ps.display === "none") return;
      if (ps.visibility !== "visible") return;
      const w = parseFloat(ps.width);
      const h = parseFloat(ps.height);
      if (!(w > 0 && h > 0)) return;
      let left;
      let top;
      if (ps.position === "absolute" || ps.position === "fixed") {
        let holder = el;
        while (holder && holder !== document.body && getComputedStyle(holder).position === "static") holder = holder.parentElement;
        const cb = paddingBox(holder.getBoundingClientRect(), getComputedStyle(holder));
        left = ps.left !== "auto" ? cb.left + parseFloat(ps.left) : ps.right !== "auto" ? cb.right - parseFloat(ps.right) - w : cb.left;
        top = ps.top !== "auto" ? cb.top + parseFloat(ps.top) : ps.bottom !== "auto" ? cb.bottom - parseFloat(ps.bottom) - h : cb.top;
        left += parseFloat(ps.marginLeft) || 0;
        top += parseFloat(ps.marginTop) || 0;
      } else if (/^(block|flex|grid|table|list-item|flow-root)$/.test(ps.display)) {
        const box = contentBox(r, cs);
        left = box.left + (parseFloat(ps.marginLeft) || 0);
        top = which === "::before" ? box.top + (parseFloat(ps.marginTop) || 0) : box.bottom - (parseFloat(ps.marginBottom) || 0) - h;
      } else {
        return; // inline: where it sits isn't known
      }
      const m = ps.transform.match(/^matrix\(([^)]+)\)$/);
      if (m) {
        const v = m[1].split(",").map(Number);
        left += v[4] || 0;
        top += v[5] || 0;
      }
      const box = { left, top, width: w, height: h, right: left + w, bottom: top + h };
      paintBox(out, box, ps);
      // Its text, when it is one plain string ("?" on a number): a line in its box.
      const said = ps.content.match(/^"((?:[^"\\]|\\.)*)"$/);
      if (said && said[1]) boxText(said[1].replace(/\\(.)/g, "$1"), contentBox(box, ps), ps, parseColor(ps.color), out, ps.textAlign);
    }

    function clipFor(box, radii) {
      const id = `clip-${++clips}`;
      const shapeOf = sink();
      shape(shapeOf, box.left, box.top, box.width, box.height, radii, "");
      defs.push(`<clipPath id="${id}">${shapeOf.lines.map((line) => line.trim()).join("")}</clipPath>`);
      return id;
    }

    // ----- text -----

    // Each line of a text as the browser broke it, at the place it drew it, with its font. Its first
    // letter's left and its last one's right (from, to), with no space round them, are the ends of a
    // dotted line under it, and of a sample value's shading behind it.
    function text(node, out) {
      const parent = node.parentElement;
      if (!parent || !node.data.trim()) return;
      const cs = getComputedStyle(parent);
      if (cs.visibility !== "visible") return;
      const pre = /^(pre|pre-wrap|break-spaces)$/.test(cs.whiteSpace);
      const range = document.createRange();
      range.selectNodeContents(node);
      const all = Array.from(range.getClientRects()).filter((rect) => rect.width > 0.01 && rect.height > 0);
      if (!all.length) return;
      const lines = [];
      if (all.length === 1) {
        // One line: it starts at its first character that isn't a space (a space between two
        // inline elements is drawn, and would move the text left).
        const letter = node.data.search(/\S/);
        const first = pre ? 0 : letter;
        range.setStart(node, first);
        range.setEnd(node, first + (node.data.codePointAt(first) > 0xffff ? 2 : 1));
        const start = Array.from(range.getClientRects()).find((rect) => rect.height > 0) || all[0];
        range.setStart(node, letter);
        range.setEnd(node, node.data.trimEnd().length);
        const ink = range.getBoundingClientRect();
        lines.push({ raw: node.data, left: start.left, top: all[0].top, height: all[0].height, from: ink.left, to: ink.right });
      } else {
        // More than one line: which line each character is on.
        const data = node.data;
        let line = null;
        for (let i = 0; i < data.length;) {
          const size = data.codePointAt(i) > 0xffff ? 2 : 1;
          const ch = data.slice(i, i + size);
          range.setStart(node, i);
          range.setEnd(node, i + size);
          i += size;
          const rects = Array.from(range.getClientRects()).filter((rect) => rect.height > 0);
          const rect = rects[rects.length - 1];
          if (!rect) { if (line) line.raw += ch; continue; }
          const blank = /\s/.test(ch);
          if (!line || Math.abs(rect.top - line.top) > line.height / 2) {
            if (blank && !pre) continue; // a space at a break belongs to no line
            line = { raw: ch, left: rect.left, top: rect.top, height: rect.height, from: Infinity, to: -Infinity };
            lines.push(line);
          } else {
            line.raw += ch;
          }
          if (!blank) {
            line.from = Math.min(line.from, rect.left);
            line.to = Math.max(line.to, rect.right);
          }
        }
      }
      const { solid, dotted } = decorationsOf(parent);
      const shade = shadeOf(parent);
      const font = fontOf(cs);
      const color = parseColor(cs.color);
      if (!color || color.a === 0) return;
      for (const line of lines) {
        let words = pre ? line.raw.replace(/[\r\n]/g, "") : line.raw.replace(/[\t\n\r\f ]+/g, " ").trim();
        words = transformed(words, cs.textTransform);
        if (!words) continue;
        const baseline = line.top + line.height * font.ascent;
        if (shade && line.to > line.from) out.leaf("rect", { x: X(line.from), y: Y(line.top), width: num(line.to - line.from), height: num(line.height), rx: 2 }, null, shade);
        out.leaf("text", {
          x: X(line.left), y: Y(baseline),
          ...font.attrs,
          "text-decoration": solid || null,
          "xml:space": / {2}|^ | $/.test(words) ? "preserve" : null,
        }, words, fillOf(color));
        // The dots start on a whole pixel, wherever the text does: small dots each across two pixels
        // blur into the gaps between them, and the line comes out plain.
        if (line.to > line.from) for (const d of dotted) {
          const x = X(line.from);
          const y = Y(baseline + d.offset + d.width / 2);
          out.leaf("line", { x1: x, y1: y, x2: X(line.to), y2: y, "stroke-dashoffset": num(x - Math.floor(x)) || null }, null, strokeOf(d.color, d.width, d.style));
        }
      }
    }

    // A line's decorations, from the element or the inline elements round it, as CSS carries them:
    // `solid`, for the text's own attribute, which draws a plain line whatever its style; `dotted`,
    // each dotted or dashed underline (a sample value's), to draw as a line of its own.
    function decorationsOf(el) {
      const solid = new Set();
      const dotted = [];
      for (let at = el; at && at !== frame; at = at.parentElement) {
        const s = getComputedStyle(at);
        const style = s.textDecorationStyle;
        for (const d of String(s.textDecorationLine).split(/\s+/)) {
          if (d === "underline" && (style === "dotted" || style === "dashed")) {
            const color = parseColor(s.textDecorationColor);
            if (color && color.a > 0) dotted.push({ color, style, width: parseFloat(s.textDecorationThickness) || 1, offset: parseFloat(s.textUnderlineOffset) || 3 });
          } else if (d === "underline" || d === "line-through" || d === "overline") {
            solid.add(d);
          }
        }
        if (s.display !== "inline") break;
      }
      return { solid: Array.from(solid).join(" "), dotted };
    }

    // The paint of the shading behind a sample value's letters, as fermata.css's highlights have it:
    // light on the main button. null for any other text.
    function shadeOf(el) {
      if (!el.closest(".wf-sample")) return null;
      return el.closest(".wf-button.is-primary:not(:disabled)") ? ' fill="#ffffff" fill-opacity="0.22"' : ' fill="#000000" fill-opacity="0.085"';
    }

    function transformed(words, how) {
      if (how === "uppercase") return words.toUpperCase();
      if (how === "lowercase") return words.toLowerCase();
      if (how === "capitalize") return words.replace(/(^|\s)(\S)/g, (_, space, ch) => space + ch.toUpperCase());
      return words;
    }

    // The font's attributes for <text>, and where its baseline sits in a line's box (a share of
    // its height, as the font's own ascent and descent split it).
    function fontOf(cs) {
      const key = `${cs.fontStyle}|${cs.fontWeight}|${cs.fontSize}|${cs.fontFamily}|${cs.letterSpacing}`;
      if (metrics.has(key)) return metrics.get(key);
      canvas.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = canvas.measureText("Hg");
      const a = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8;
      const d = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
      const weight = String(cs.fontWeight);
      const font = {
        ascent: a / (a + d), a, d, css: canvas.font,
        attrs: {
          "font-family": cs.fontFamily.replace(/"/g, "'"),
          "font-size": num(parseFloat(cs.fontSize)),
          "font-weight": weight === "400" || weight === "normal" ? null : weight,
          "font-style": cs.fontStyle === "normal" ? null : cs.fontStyle,
          "letter-spacing": cs.letterSpacing && cs.letterSpacing !== "normal" && parseFloat(cs.letterSpacing) ? num(parseFloat(cs.letterSpacing)) : null,
        },
      };
      metrics.set(key, font);
      return font;
    }

    // One line of text in a box, as a control draws its value: from the start of its content
    // box (or centred, or at its end), centred top to bottom, cut to the box's width.
    function boxText(words, box, cs, color, out, align = cs.textAlign) {
      if (!words || !color || color.a === 0) return;
      const font = fontOf(cs);
      canvas.font = font.css;
      const chars = Array.from(words);
      while (chars.length && canvas.measureText(chars.join("")).width > box.width + 0.5) chars.pop();
      const shown = chars.join("");
      if (!shown) return;
      const w = canvas.measureText(shown).width;
      const x = /^(center|-webkit-center)$/.test(align) ? box.left + (box.width - w) / 2
        : /^(right|end|-webkit-right)$/.test(align) ? box.right - w : box.left;
      const baseline = box.top + (box.height - (font.a + font.d)) / 2 + font.a;
      out.leaf("text", {
        x: X(x), y: Y(baseline), ...font.attrs,
        "xml:space": / {2}|^ | $/.test(shown) ? "preserve" : null,
      }, shown, fillOf(color));
    }

    // ----- controls, icons, pictures -----

    function control(el, cs, r, out) {
      const tag = el.localName;
      const type = tag === "input" ? String(el.type || "text").toLowerCase() : tag;
      const box = contentBox(r, cs);
      const appearance = cs.appearance || cs.webkitAppearance || "auto";
      if (type === "checkbox" || type === "radio") {
        if (appearance === "none") return; // drawn by its CSS: the box and its ::before
        nativeMark(el, type, r, out);
        return;
      }
      if (/^(hidden|range|color|file|image)$/.test(type)) return;
      if (/^(button|submit|reset)$/.test(type)) {
        boxText(el.value, box, cs, parseColor(cs.color), out, "center");
        return;
      }
      if (tag === "select") {
        const option = el.options[el.selectedIndex];
        boxText(option ? option.label : "", box, cs, parseColor(cs.color), out);
        selectArrow(el, cs, r, out);
        return;
      }
      const placeholder = !el.value;
      let words = placeholder ? el.placeholder || "" : el.value;
      const color = parseColor(placeholder ? getComputedStyle(el, "::placeholder").color : cs.color);
      if (type === "password" && !placeholder) words = "•".repeat(Array.from(words).length);
      if (tag === "textarea") {
        areaText(words, box, cs, color, out);
        return;
      }
      boxText(words.replace(/[\r\n]+/g, " "), box, cs, color, out);
    }

    // A text area's lines, broken at its width, as many as its height holds.
    function areaText(words, box, cs, color, out) {
      if (!words || !color || color.a === 0) return;
      const font = fontOf(cs);
      canvas.font = font.css;
      const size = parseFloat(cs.fontSize) || 14;
      const lineHeight = parseFloat(cs.lineHeight) || size * 1.2;
      const lines = [];
      for (const paragraph of words.split(/\r?\n/)) {
        let line = "";
        for (const ch of Array.from(paragraph)) {
          if (line && canvas.measureText(line + ch).width > box.width) {
            const cut = line.lastIndexOf(" ");
            if (cut > 0 && ch !== " ") { lines.push(line.slice(0, cut)); line = line.slice(cut + 1) + ch; } else { lines.push(line); line = ch === " " ? "" : ch; }
          } else line += ch;
        }
        lines.push(line);
      }
      lines.forEach((line, i) => {
        const top = box.top + i * lineHeight;
        if (top + lineHeight > box.bottom + 1 || !line) return;
        out.leaf("text", {
          x: X(box.left), y: Y(top + (lineHeight - (font.a + font.d)) / 2 + font.a), ...font.attrs,
          "xml:space": / {2}|^ | $/.test(line) ? "preserve" : null,
        }, line, fillOf(color));
      });
    }

    // fermata.css draws a dropdown's arrow with two gradients, each half of a small square, side
    // by side at the right: together, a triangle pointing down. A native one gets a chevron.
    function selectArrow(el, cs, r, out) {
      const color = parseColor(cs.color);
      if (!color) return;
      const pad = paddingBox(r, cs);
      const appearance = cs.appearance || cs.webkitAppearance || "auto";
      if (appearance === "none") {
        if (!/gradient/.test(cs.backgroundImage)) return;
        const rights = Array.from(String(cs.backgroundPosition).matchAll(/calc\(100% - ([\d.]+)px\)/g), (m) => parseFloat(m[1]));
        const size = parseFloat(cs.backgroundSize) || 5;
        const [first = 20, second = 15] = rights;
        const left = pad.right - first - size;
        const right = pad.right - second;
        const top = pad.top + (pad.height - size) / 2;
        out.leaf("path", { d: `M${X(left)} ${Y(top)}H${X(right)}L${X((left + right) / 2)} ${Y(top + size)}Z` }, null, fillOf(color));
        return;
      }
      const cx = pad.right - 10;
      const cy = pad.top + pad.height / 2;
      out.leaf("path", { d: `M${X(cx - 4)} ${Y(cy - 2)}L${X(cx)} ${Y(cy + 2)}L${X(cx + 4)} ${Y(cy - 2)}`, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, null, strokeOf(color, 1.5, "solid"));
    }

    function nativeMark(el, type, r, out) {
      const accent = parseColor(getComputedStyle(el).accentColor) || parseColor(ACCENT);
      const on = el.checked;
      const ink = el.disabled ? parseColor("#c4c4c4") : on ? (accent.a ? accent : parseColor(ACCENT)) : parseColor(NATIVE_LINE);
      const white = parseColor("#ffffff");
      if (type === "radio") {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const rad = Math.min(r.width, r.height) / 2;
        out.leaf("circle", { cx: X(cx), cy: Y(cy), r: num(rad - 0.5) }, null, `${fillOf(white)}${strokeOf(ink, 1, "solid")}`);
        if (on) out.leaf("circle", { cx: X(cx), cy: Y(cy), r: num(rad * 0.5) }, null, fillOf(ink));
        return;
      }
      const s = Math.min(r.width, r.height);
      const x = r.left + (r.width - s) / 2;
      const y = r.top + (r.height - s) / 2;
      if (on || el.indeterminate) {
        out.leaf("rect", { x: X(x), y: Y(y), width: num(s), height: num(s), rx: 2 }, null, fillOf(ink));
        const d = el.indeterminate
          ? `M${X(x + s * 0.25)} ${Y(y + s / 2)}H${X(x + s * 0.75)}`
          : `M${X(x + s * 0.22)} ${Y(y + s * 0.52)}L${X(x + s * 0.42)} ${Y(y + s * 0.72)}L${X(x + s * 0.78)} ${Y(y + s * 0.3)}`;
        out.leaf("path", { d, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, null, strokeOf(white, 2, "solid"));
      } else {
        out.leaf("rect", { x: X(x + 0.5), y: Y(y + 0.5), width: num(s - 1), height: num(s - 1), rx: 2 }, null, `${fillOf(white)}${strokeOf(ink, 1, "solid")}`);
      }
    }

    // An inline SVG icon, moved and scaled to where the page drew it, with its shapes, text and
    // paint only (scrubbed). currentColor becomes the color it had, which a design tool may not know.
    function icon(el, cs, r, out) {
      if (!(r.width > 0 && r.height > 0)) return;
      const color = parseColor(cs.color);
      const hex = color ? color.hex : "#000000";
      let sx = 1;
      let sy = 1;
      let tx = r.left;
      let ty = r.top;
      const vb = el.getAttribute("viewBox") && el.viewBox && el.viewBox.baseVal;
      if (vb && vb.width > 0 && vb.height > 0) {
        sx = r.width / vb.width;
        sy = r.height / vb.height;
        const par = (el.getAttribute("preserveAspectRatio") || "xMidYMid meet").trim().split(/\s+/);
        if (par[0] !== "none") {
          const s = par[1] === "slice" ? Math.max(sx, sy) : Math.min(sx, sy);
          const spareX = r.width - vb.width * s;
          const spareY = r.height - vb.height * s;
          tx += /^xMid/.test(par[0]) ? spareX / 2 : /^xMax/.test(par[0]) ? spareX : 0;
          ty += /YMid$/.test(par[0]) ? spareY / 2 : /YMax$/.test(par[0]) ? spareY : 0;
          sx = s;
          sy = s;
        }
        tx -= vb.x * sx;
        ty -= vb.y * sy;
      }
      const attrs = { transform: `translate(${X(tx)} ${Y(ty)})${Math.abs(sx - 1) > 1e-4 || Math.abs(sy - 1) > 1e-4 ? ` scale(${num4(sx)} ${num4(sy)})` : ""}` };
      for (const name of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "fill-rule"]) {
        if (el.hasAttribute(name) && !unsafeValue(el.getAttribute(name))) attrs[name] = el.getAttribute(name).replace(/currentColor/gi, hex);
      }
      if (!attrs.fill) {
        const fill = parseColor(cs.fill);
        if (fill) attrs.fill = fill.hex;
      }
      const clean = el.cloneNode(true);
      scrub(clean);
      const serializer = new XMLSerializer();
      const inner = Array.from(clean.childNodes, (node) => serializer.serializeToString(node)).join("")
        .replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")
        .replace(/currentColor/gi, hex);
      out.open("g", attrs);
      if (inner.trim()) out.raw(inner.trim());
      out.close("g");
    }

    // What an icon keeps: shapes, text, gradients, clips and masks, and how they are painted.
    // Anything else goes with what is in it (a script, foreignObject, an image, a link, an
    // animation), as do an event handler, a link to anything but a part of the icon (#id), and a
    // value that names an address. The copy is never in the page, so nothing in it runs.
    function scrub(node) {
      for (const kid of Array.from(node.childNodes)) {
        if (kid.nodeType === 3) continue;
        if (kid.nodeType !== 1 || kid.namespaceURI !== SVG_NS || !ICON_TAGS.has(kid.localName)) {
          kid.remove();
          continue;
        }
        for (const attr of Array.from(kid.attributes)) {
          const link = attr.localName === "href" || attr.localName === "base";
          if (/^on/i.test(attr.localName) || (link && !/^#[\w.:-]*$/.test(attr.value.trim())) || (!link && unsafeValue(attr.value))) {
            kid.removeAttributeNode(attr);
          }
        }
        scrub(kid);
      }
    }

    // A picture's place: a light box with a cross, as wireframes mark one, in the screen's own
    // grays (--wf-fill and --wf-line in fermata.css), or theirs when the screen has none.
    function placeholder(el, box, out) {
      if (!(box.width > 0 && box.height > 0)) return;
      const screen = el.closest(".fm-screen");
      const gray = (name, value) => parseColor(screen && getComputedStyle(screen).getPropertyValue(name)) || parseColor(value);
      const line = gray("--wf-line", "#d9d9d9");
      out.leaf("rect", { x: X(box.left + 0.5), y: Y(box.top + 0.5), width: num(box.width - 1), height: num(box.height - 1) }, null, `${fillOf(gray("--wf-fill", "#f5f5f5"))}${strokeOf(line, 1, "solid")}`);
      out.leaf("path", { d: `M${X(box.left)} ${Y(box.top)}L${X(box.right)} ${Y(box.bottom)}M${X(box.right)} ${Y(box.top)}L${X(box.left)} ${Y(box.bottom)}` }, null, strokeOf(line, 1, "solid"));
    }

    // ----- writing -----

    function sink() {
      const s = {
        lines: [], depth: 2, clip: null,
        open(tag, attrs) { s.lines.push(`${"  ".repeat(s.depth)}<${tag}${attrString(attrs)}>`); s.depth++; },
        close(tag) { s.depth--; s.lines.push(`${"  ".repeat(s.depth)}</${tag}>`); },
        leaf(tag, attrs, body, paint = "") {
          const head = `${"  ".repeat(s.depth)}<${tag}${attrString(attrs)}${paint}`;
          s.lines.push(body == null ? `${head}/>` : `${head}>${esc(body)}</${tag}>`);
        },
        raw(markup) { s.lines.push(`${"  ".repeat(s.depth)}${markup}`); },
      };
      return s;
    }

    function uniqueId(id) {
      uniqueId.used = uniqueId.used || new Set();
      let name = String(id).replace(/[^\w.-]/g, "_");
      if (!/^[A-Za-z_]/.test(name)) name = `_${name}`;
      let k = 1;
      let out = name;
      while (uniqueId.used.has(out)) out = `${name}_${++k}`;
      uniqueId.used.add(out);
      return out;
    }
  }

  // ---------- shared ----------

  function attrString(attrs) {
    let text = "";
    for (const [name, value] of Object.entries(attrs || {})) {
      if (value == null || value === "") continue;
      text += ` ${name}="${esc(String(value))}"`;
    }
    return text;
  }

  // Text and attribute values for XML, without the characters XML doesn't allow.
  function esc(text) {
    return String(text)
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function num(v) {
    const r = Math.round(v * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  }

  function num4(v) {
    return Math.round(v * 10000) / 10000;
  }

  // A computed color as #rrggbb and its alpha; null for one it can't read.
  function parseColor(value) {
    const text = String(value || "").trim().toLowerCase();
    if (!text || text === "none") return null;
    if (text === "transparent") return { hex: "#000000", a: 0 };
    let m = text.match(/^#([0-9a-f]{3,8})$/);
    if (m) {
      let h = m[1];
      if (h.length <= 4) h = h.split("").map((c) => c + c).join("");
      return { hex: `#${h.slice(0, 6)}`, a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
    }
    m = text.match(/^rgba?\(([^)]*)\)$/);
    if (!m) return null;
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    const channel = (s) => Math.max(0, Math.min(255, Math.round(s.endsWith("%") ? (parseFloat(s) * 255) / 100 : parseFloat(s))));
    const [r, g, b] = parts.slice(0, 3).map(channel);
    const a = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
    return { hex, a: Number.isFinite(a) ? a : 1 };
  }

  function fillOf(color) {
    if (!color || color.a === 0) return ' fill="none"';
    return ` fill="${color.hex}"${color.a < 1 ? ` fill-opacity="${num(color.a)}"` : ""}`;
  }

  // A stroke, dashed or dotted as Chrome draws a border so: dashes three times the width.
  function strokeOf(color, w, style) {
    let text = ` stroke="${color.hex}" stroke-width="${num(w)}"`;
    if (color.a < 1) text += ` stroke-opacity="${num(color.a)}"`;
    if (style === "dashed") text += ` stroke-dasharray="${num(w * 3)} ${num(w * 3)}"`;
    else if (style === "dotted") text += ` stroke-dasharray="${num(w)} ${num(w)}"`;
    return text;
  }
}
