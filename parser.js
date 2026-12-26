// Wyszukuje kwoty w tekście. findAmounts(text, host) -> [{ amount, code, start, end }]
var KwotaParser = (() => {
  const CODES = "USD|EUR|GBP|CHF|CZK|SEK|NOK|DKK|HUF|JPY|CNY|CAD|AUD|NZD|UAH|RON|BGN|TRY|ILS|INR|KRW|HKD|SGD|THB|MXN|BRL|ZAR|IDR|PHP|MYR|CLP|ISK|AED|SAR|QAR|KWD|BHD|OMR|JOD|EGP|MAD|TND|GEL|AMD|AZN|KZT|RSD|MKD|BAM|MDL|VND|TWD|PKR|LKR|BDT|NPR|KES|NGN|GHS|TZS|UGX|ETB|ARS|COP|PEN|UYU|DOP|CRC|JMD|RUB|BYN";
  const LOWER = "usd|eur|gbp|chf|czk|sek|nok|dkk|huf|jpy|cny|cad|aud|uah";
  const SYMBOLS = {
    "US$": "USD", "CA$": "CAD", "C$": "CAD", "AU$": "AUD", "A$": "AUD", "NZ$": "NZD", "HK$": "HKD",
    "S$": "SGD", "NT$": "TWD", "MX$": "MXN", "R$": "BRL", "$": "$", "€": "EUR", "£": "GBP", "¥": "¥", "￥": "¥",
    "₴": "UAH", "₹": "INR", "₩": "KRW", "₺": "TRY", "₪": "ILS", "฿": "THB", "₫": "VND", "₱": "PHP", "₸": "KZT", "₾": "GEL",
  };
  const WORDS = [
    [/^(dolar|dollar)\p{L}*\s+(kanad|canad)/iu, "CAD"], [/^(dolar|dollar)\p{L}*\s+austral/iu, "AUD"],
    [/^(dolar|dollar)/iu, "USD"], [/^euro/iu, "EUR"], [/^(funt|pound)/iu, "GBP"], [/^frank/iu, "CHF"],
    [/^(jen|yen)/iu, "JPY"], [/^(juan|yuan)/iu, "CNY"], [/^hryw/iu, "UAH"], [/^forint/iu, "HUF"],
    [/^koron\p{L}*\s+czes/iu, "CZK"], [/^koron\p{L}*\s+szw/iu, "SEK"], [/^koron\p{L}*\s+norw/iu, "NOK"],
    [/^koron\p{L}*\s+duń/iu, "DKK"], [/^(koron|kr)/iu, "kr"], [/^kč/iu, "CZK"], [/^ft/iu, "HUF"], [/^lei/iu, "RON"], [/^fr/iu, "CHF"],
  ];
  const MULT = [
    [/^(k|tys|thousand)/iu, 1e3], [/^(mld|miliard|billion|bn|b$)/iu, 1e9],
    [/^(bln|bilion|trillion|tn|t$)/iu, 1e12], [/^(mln|mn|milion|million|m$)/iu, 1e6],
  ];

  const esc = (s) => s.replace(/[$]/g, "\\$&");
  const END = "(?!\\p{L})";
  const GAP = "\\s{0,2}";
  const symbols = Object.keys(SYMBOLS).sort((a, b) => b.length - a.length).map(esc).join("|");
  const abbr = `(?:${CODES}|${LOWER}|[Kk][Rr]|[Kk]č|Ft|Fr)${END}\\.?`;
  const words = `(?:koron\\p{L}*|dolar\\p{L}*|dollars?)(?:\\s+(?:czesk|szwedz|norwes|duńsk|kanad|canad|austral)\\p{L}*)?${END}`
    + `|(?:euro|funt(?:y|ów|a|om|ami)?|pounds?|frank(?:i|ów|a)|jen(?:y|ów|a)?|yen|juan(?:y|ów|a)?|yuan|hryw\\p{L}*|forint\\p{L}*|lei)${END}`;
  const num = "(?:"
    + "\\d{1,3}(?:([ \\u00a0\\u202f\\u2009.,'’])\\d{3})(?:\\k<SEP>\\d{3})*(?:[.,]\\d+)?(?![\\d])"
    + "|\\d{1,2}(?:,\\d{2})+,\\d{3}(?:\\.\\d+)?(?!\\d)"
    + "|\\d+(?:[.,]\\d+)?)";
  const number = (id) => `(?<n${id}>${num.replace("([", `(?<s${id}>[`).replace("SEP", `s${id}`)})(?:[.,][-–—]+)?`;
  const mult = (id) => `(?:\\s?(?<m${id}>tys|thousand|mld|miliard\\p{L}*|billion|bilion\\p{L}*|bln|trillion|mln|milion\\p{L}*|million)${END}\\.?|(?<x${id}>[kKmMbBT]|bn|mn|tn)${END})?`;

  const RE = new RegExp(
    `(?<![\\p{L}\\d])(?<c1>(?:${symbols})|${abbr})${GAP}${number(1)}${mult(1)}(?:\\s?(?<iso>(?:${CODES})${END}))?`
    + `|(?<![\\d.,])${number(2)}${mult(2)}${GAP}(?<c2>(?:${symbols})(?!\\d)|${abbr}|(?:${words}))`,
    "gu");

  function toNumber(s) {
    s = s.replace(/[\s'’]/g, "");
    const seps = s.match(/[.,]/g) || [];
    if (!seps.length) return Number(s);
    const last = seps[seps.length - 1];
    const tail = s.length - s.lastIndexOf(last) - 1;
    // Ten sam separator wielokrotnie albo dokładnie 3 cyfry po jedynym (1.299 / 1,299) = tysiące.
    const thousands = new Set(seps).size === 1
      && (seps.length > 1 || (tail === 3 && /^[1-9]\d{0,2}[.,]/.test(s)));
    if (thousands) return Number(s.replace(/[.,]/g, ""));
    const i = s.lastIndexOf(last);
    return Number(s.slice(0, i).replace(/[.,]/g, "") + "." + s.slice(i + 1));
  }

  // Symbole wspólne dla kilku walut rozstrzyga domena strony.
  function byHost(symbol, host) {
    const is = (re) => re.test(host);
    if (symbol === "$") {
      return is(/\.ca$/) ? "CAD" : is(/\.au$/) ? "AUD" : is(/\.nz$/) ? "NZD" : is(/\.hk$/) ? "HKD"
        : is(/\.sg$/) ? "SGD" : is(/\.mx$/) ? "MXN" : "USD";
    }
    if (symbol === "¥") return is(/\.cn$|(^|\.)(taobao|tmall|1688|jd)\.com$/) ? "CNY" : "JPY";
    if (symbol === "kr") return is(/\.no$/) ? "NOK" : is(/\.dk$/) ? "DKK" : is(/\.is$/) ? "ISK" : "SEK";
    return symbol;
  }

  function toCode(token, host) {
    if (SYMBOLS[token]) return byHost(SYMBOLS[token], host);
    const t = token.replace(/\.$/, "");
    if (/^[a-z]{3}$/i.test(t) && CODES.split("|").includes(t.toUpperCase())) return t.toUpperCase();
    const w = WORDS.find(([re]) => re.test(t));
    return w && byHost(w[1], host);
  }

  function findAmounts(text, host = "") {
    const out = [];
    for (const m of text.matchAll(RE)) {
      const g = m.groups;
      const code = g.iso || toCode(g.c1 || g.c2, host);
      const suffix = g.m1 || g.x1 || g.m2 || g.x2;
      const factor = suffix ? MULT.find(([re]) => re.test(suffix))[1] : 1;
      const amount = toNumber(g.n1 || g.n2) * factor;
      if (code && Number.isFinite(amount)) out.push({ amount, code, start: m.index, end: m.index + m[0].length });
    }
    return out;
  }
  return { findAmounts };
})();
if (typeof module !== "undefined") module.exports = KwotaParser;
