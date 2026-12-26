(() => {
  const MAX_TEXT = 1000, MAX_ROWS = 5;
  const BARE_NUMBER = /^[\d\s.,'’]*\d[\d\s.,'’]*$/;
  let host = null, seq = 0;

  const fmt = (v, currency) => new Intl.NumberFormat("pl-PL", {
    style: "currency", currency, currencyDisplay: currency === "PLN" ? "symbol" : "code",
    useGrouping: "always",
    minimumFractionDigits: currency !== "PLN" && Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: v !== 0 && Math.abs(v) < 0.1 ? 4 : 2,
  }).format(v);

  function hide() { seq++; host?.remove(); host = null; }

  // Zaznaczenie w polu tekstowym (hasła pomijamy) lub zwykłym tekście.
  function readSelection() {
    const el = document.activeElement;
    if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName)) {
      if (el.type === "password") return null;
      let text = "";
      try { text = el.value.slice(el.selectionStart, el.selectionEnd); } catch { /* np. type=number */ }
      if (text) return { text, rect: el.getBoundingClientRect() };
    }
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    return { text: sel.toString(), rect: range.getBoundingClientRect(), range };
  }

  // Zaznaczono samą liczbę (np. dwuklikiem): waluty szukamy tuż obok.
  function findAround(range) {
    let el = range.commonAncestorContainer;
    if (el.nodeType !== 1) el = el.parentElement;
    for (let i = 0; el && i < 3 && el !== document.body; i++, el = el.parentElement) {
      const before = document.createRange(), after = document.createRange();
      before.selectNodeContents(el); before.setEnd(range.startContainer, range.startOffset);
      after.selectNodeContents(el); after.setStart(range.endContainer, range.endOffset);
      const pre = before.toString().slice(-20), mid = range.toString();
      const hit = KwotaParser.findAmounts(pre + mid + after.toString().slice(0, 25), location.hostname)
        .filter((a) => a.start < pre.length + mid.length && a.end > pre.length);
      if (hit.length) return hit;
    }
    return [];
  }

  function show(rect, rows, note) {
    hide();
    host = document.createElement("div");
    host.style.cssText = "all:initial;position:fixed;z-index:2147483647;left:0;top:0;pointer-events:none";
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      .box{font:13px/1.35 system-ui,sans-serif;background:#16202b;color:#fff;padding:8px 12px;border-radius:8px;
        box-shadow:0 4px 18px rgba(0,0,0,.35);border:1px solid #3a4a5c;width:max-content;max-width:320px}
      .pln{font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}
      .src{color:#b6c4d2;font-size:12px}
      .row+.row{margin-top:6px;padding-top:6px;border-top:1px solid #33424f}`;
    const box = document.createElement("div");
    box.className = "box";
    const add = (parent, cls, text) => {
      const d = document.createElement("div");
      d.className = cls; if (text) d.textContent = text;
      parent.append(d); return d;
    };
    for (const r of rows) {
      const row = add(box, "row");
      add(row, "pln", r.pln);
      add(row, "src", r.src);
    }
    if (note) add(box, "src", note);
    root.append(style, box);
    document.documentElement.append(host);
    const { width: w, height: h } = box.getBoundingClientRect();
    const top = rect.top - h - 8 >= 4 ? rect.top - h - 8 : rect.bottom + 8;
    const left = rect.left + rect.width / 2 - w / 2;
    host.style.left = `${Math.max(4, Math.min(left, innerWidth - w - 4))}px`;
    host.style.top = `${Math.max(4, Math.min(top, innerHeight - h - 4))}px`;
  }

  async function update() {
    const s = readSelection();
    if (!s || !s.text.trim() || s.text.length > MAX_TEXT) return hide();
    let found = KwotaParser.findAmounts(s.text, location.hostname);
    if (!found.length && s.range && BARE_NUMBER.test(s.text)) found = findAround(s.range);
    if (!found.length) return hide();

    const id = ++seq;
    let res;
    try { res = await chrome.runtime.sendMessage("getRates"); }
    catch { return; } // wtyczkę przeładowano, a strona ma jeszcze starą wersję skryptu
    if (id !== seq) return;
    if (!res?.rates) return show(s.rect, [], "Nie udało się pobrać kursów NBP. Sprawdź połączenie.");

    const rows = found.filter((a) => res.rates[a.code]).slice(0, MAX_ROWS).map((a) => {
      const { mid, date } = res.rates[a.code];
      const rate = mid.toLocaleString("pl-PL", { maximumSignificantDigits: 5 });
      return {
        pln: fmt(a.amount * mid, "PLN"),
        src: `${fmt(a.amount, a.code)} · kurs ${rate} · NBP ${date.split("-").reverse().join(".")}`,
      };
    });
    rows.length ? show(s.rect, rows) : show(s.rect, [], `NBP nie podaje kursu ${found[0].code}.`);
  }

  addEventListener("mousedown", hide, true);
  addEventListener("scroll", hide, true);
  addEventListener("mouseup", () => setTimeout(update, 10), true);
  addEventListener("keyup", (e) => {
    if (e.key === "Escape") hide();
    else if (e.key === "Shift" || e.shiftKey || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a")) update();
    else if (host && !["Control", "Meta", "Alt", "c", "C"].includes(e.key)) hide();
  }, true);
})();
