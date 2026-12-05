// ../macro-desk-uk/lib/uk-data.ts
var ons = "https://www.ons.gov.uk/";
var bank = "https://www.bankofengland.co.uk/";
var mpc = bank + "monetary-policy/the-interest-rate-bank-rate";
function reading(id, name, basis, unit, source, url, value, period, next = null, code) {
  return { id, name, basis, unit, source, url, value, period, next, code, status: "Cached", checked: "2026-12-02" };
}
var saved = [
  reading("rate", "Bank Rate", "Policy rate", "%", "Bank of England", bank + "boeapps/database/Bank-Rate.asp", 4, "2026-11-05", "2026-12-17", "IUDBEDR"),
  reading("cpi", "CPI inflation", "Annual change", "%", "ONS", ons + "economy/inflationandpriceindices/timeseries/d7g7/mm23", 3.6, "2026-10", "2026-12-16"),
  reading("jobs", "Unemployment", "Three-month rate \xB7 centre month", "%", "ONS", ons + "employmentandlabourmarket/peoplenotinwork/unemployment/timeseries/mgsx/lms", 4.6, "2026-08", "2026-12-15"),
  reading("gdp", "Monthly GDP estimate", "Output measure \xB7 monthly growth", "%", "ONS", ons + "economy/grossdomesticproductgdp/timeseries/ecyx/mgdp", 0.2, "2026-09", "2026-12-11"),
  reading("retail", "Retail sales", "GB volume \xB7 seasonally adjusted index", " pts", "ONS", ons + "businessindustryandtrade/retailindustry/timeseries/j5ek/drsi", 103.6, "2026-10", "2026-12-18"),
  reading("pmi", "Flash composite PMI", "Preliminary output index", " pts", "S&P Global", "https://www.spglobal.com/content/dam/spglobal/mi/en/documents/news-insights/research/2026/11/6328073_6328053_0.1.pdf", 52.3, "2026-11"),
  reading("fx", "GBP/USD", "Daily reference \xB7 USD per GBP", "", "Bank of England", bank + "boeapps/database/Rates.asp?into=GBP&rateview=A", 1.3028, "2026-12-01", null, "XUDLUSS"),
  reading("ftse", "FTSE 100", "Closing index", " pts", "Alliance News", "https://www.ajbell.co.uk/news/articles/late-market-roundup-ftse-100-ends-higher-us-stocks-grow-strength", 10785.39, "2026-12-01"),
  reading("gilt", "10-year gilt yield", "Nominal zero-coupon yield", "%", "Bank of England", bank + "boeapps/database/FromShowColumns.asp?Datefrom=01/Nov/2026&Dateto=now&SeriesCodes=IUDMNZC&UsingCodes=Y&html.x=yes", 5.1686, "2026-11-30", null, "IUDMNZC")
];

// ../macro-desk-uk/lib/uk-providers.ts
async function get(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6500), cache: "no-store" });
  if (!r.ok) throw Error("Source unavailable");
  return r;
}
function isoDate(text) {
  if (!text || !/^(\d{1,2} [A-Za-z]{3,9} \d{2,4}|\d{4}-\d{2}-\d{2}(T.*)?)$/.test(text.trim())) return null;
  const value = Date.parse(text.trim());
  return Number.isFinite(value) ? new Date(value).toISOString().slice(0, 10) : null;
}
async function update(row) {
  const checked = (/* @__PURE__ */ new Date()).toISOString();
  if (row.source === "ONS") {
    const data = await (await get(row.url + "/data")).json();
    const points2 = data.months.flatMap((p) => {
      if (!/^\d{4} [A-Z]{3}$/i.test(p.date) || !/^-?\d+(\.\d+)?$/.test(String(p.value))) return [];
      const [year, month] = p.date.split(" ");
      const period = isoDate("01 " + month + " " + year)?.slice(0, 7);
      return period ? [{ period, value: Number(p.value) }] : [];
    }).sort((a, b) => b.period.localeCompare(a.period));
    if (!points2[0] || points2[0].period < row.period) return row;
    return { ...row, ...points2[0], checked, status: "Live", next: isoDate(data.description.nextRelease) };
  }
  if (!row.code) return row;
  const from = new Date(Date.now() - 864e5 * 45).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).replaceAll(" ", "/");
  const params = new URLSearchParams({ "csv.x": "yes", Datefrom: from, Dateto: "now", SeriesCodes: row.code, CSVF: "TN", UsingCodes: "Y", VPD: "Y", VFD: "N" });
  const csv = await (await get("https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?" + params)).text();
  const [header, ...lines] = csv.trim().replaceAll('"', "").split(/\r?\n/);
  const column = header.split(",").findIndex((x) => x.trim() === row.code);
  if (column < 1) return row;
  const points = lines.flatMap((line) => {
    const cells = line.split(",");
    const period = isoDate(cells[0]?.trim());
    const text = cells[column]?.trim();
    return period && /^-?\d+(\.\d+)?$/.test(text) ? [{ period, value: Number(text) }] : [];
  }).sort((a, b) => b.period.localeCompare(a.period));
  if (!points[0] || points[0].period < row.period) return row;
  return { ...row, ...points[0], checked, status: "Live" };
}
async function loadUK() {
  const [rows, nextMpc] = await Promise.all([
    Promise.all(saved.map((row) => update(row).catch(() => row))),
    get(mpc).then((r) => r.text()).then((html) => {
      const text = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
      return isoDate(text.match(/Next due:\s*(\d{1,2} [A-Za-z]+ \d{4})/i)?.[1]);
    }).catch(() => null)
  ]);
  if (nextMpc) rows[0] = { ...rows[0], next: nextMpc };
  return rows;
}
export {
  loadUK
};
