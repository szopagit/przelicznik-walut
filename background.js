// Pobiera średnie kursy NBP (tabela A: główne waluty, B: pozostałe) i trzyma je w pamięci podręcznej.
const API = "https://api.nbp.pl/api/exchangerates/tables/";
const MAX_AGE = 3 * 60 * 60 * 1000;
let pending = null;

async function fetchTable(name) {
  const res = await fetch(`${API}${name}?format=json`);
  if (!res.ok) throw new Error(`NBP ${name}: HTTP ${res.status}`);
  return (await res.json())[0];
}

async function refresh(old) {
  const [a, b] = await Promise.allSettled([fetchTable("A"), fetchTable("B")]);
  if (a.status === "rejected") throw a.reason;
  const rates = { ...old?.rates };
  for (const t of [b, a]) {
    if (t.status !== "fulfilled") continue;
    for (const r of t.value.rates) rates[r.code] = { mid: r.mid, date: t.value.effectiveDate };
  }
  const data = { rates, fetchedAt: Date.now() };
  await chrome.storage.local.set({ data });
  return data;
}

async function getRates() {
  const { data } = await chrome.storage.local.get("data");
  if (data && Date.now() - data.fetchedAt < MAX_AGE) return data.rates;
  try {
    pending ??= refresh(data).finally(() => { pending = null; });
    return (await pending).rates;
  } catch (e) {
    if (data) return data.rates; // brak sieci: ostatnie znane kursy, dymek i tak pokazuje ich datę
    throw e;
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg !== "getRates") return;
  getRates().then((rates) => reply({ rates }), (e) => reply({ error: String(e) }));
  return true;
});
chrome.runtime.onInstalled.addListener(() => { getRates().catch(() => {}); });
