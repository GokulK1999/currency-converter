const API_URL = "https://api.frankfurter.dev/v2/providers/ecb/rates";
const TIMEOUT_MS = 10000;
const SLOW_MS = 3000;

// The last four are not published by the European Central Bank,
// so choosing one leads to the empty state
const CURRENCIES = {
  AUD: "Australian dollar",
  BRL: "Brazilian real",
  CAD: "Canadian dollar",
  CHF: "Swiss franc",
  CNY: "Chinese yuan",
  EUR: "Euro",
  GBP: "British pound",
  HKD: "Hong Kong dollar",
  INR: "Indian rupee",
  JPY: "Japanese yen",
  KRW: "South Korean won",
  MYR: "Malaysian ringgit",
  NZD: "New Zealand dollar",
  SGD: "Singapore dollar",
  THB: "Thai baht",
  USD: "US dollar",
  ZAR: "South African rand",
  AED: "UAE dirham",
  BDT: "Bangladeshi taka",
  LKR: "Sri Lankan rupee",
  NPR: "Nepalese rupee",
};

const form = document.querySelector("#converter");
const amountInput = document.querySelector("#amount");
const amountError = document.querySelector("#amount-error");
const fromSelect = document.querySelector("#from");
const toSelect = document.querySelector("#to");
const swapButton = document.querySelector("#swap");
const result = document.querySelector("#result");
const resultTitle = document.querySelector("#result-title");
const resultText = document.querySelector("#result-text");
const retryButton = document.querySelector("#retry");

// ?demo=loading, ?demo=error or ?demo=empty shows that state
const demo = new URLSearchParams(window.location.search).get("demo");

// One request at a time: status is "loading", "error" or "success"
let request = { status: "loading", slow: false };

async function fetchRates() {
  if (demo === "loading") {
    // Never finishes, so the loading state stays on screen
    return new Promise(() => {});
  }

  // The error demo asks for a source that does not exist, so it really fails
  const url = demo === "error" ? API_URL.replace("ecb", "demo-error") : API_URL;
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

  // fetch does not throw on 404 or 500, so check before reading the body
  if (!response.ok) {
    const error = new Error("Bad response");
    error.status = response.status;
    throw error;
  }

  const rows = await response.json();

  // Each row is { date, base: "EUR", quote: "INR", rate: 98.57 }
  const rates = new Map(rows.map((row) => [row.quote, row.rate]));
  rates.set("EUR", 1);
  return { rates, date: rows[0].date };
}

function describeError(error) {
  if (error.status) {
    return `The rate service returned an error (status ${error.status}). Wait a few minutes, then try again.`;
  }
  if (error.name === "TimeoutError") {
    return "The rate service took too long to answer. Try again.";
  }
  if (error.name === "TypeError" && !navigator.onLine) {
    return "You appear to be offline. Check your connection, then try again.";
  }
  return "The rate service could not be reached or sent an unexpected answer. Check your connection, then try again.";
}

async function loadRates() {
  request = { status: "loading", slow: false };
  render();

  const slowTimer = setTimeout(() => {
    request.slow = true;
    render();
  }, SLOW_MS);

  try {
    const data = await fetchRates();
    request = { status: "success", ...data };
  } catch (error) {
    request = { status: "error", message: describeError(error) };
  } finally {
    clearTimeout(slowTimer);
  }
  render();
}

// Accepts 1000, 1,000 and 10.50. Returns null for anything else.
function readAmount() {
  const text = amountInput.value.replaceAll(",", "").trim();
  return /^(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

function formatMoney(value, currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(value);
}

function formatRate(value) {
  return new Intl.NumberFormat("en", { maximumSignificantDigits: 5 }).format(value);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}

function show(state, title, text) {
  result.dataset.state = state;
  resultTitle.textContent = title;
  resultText.textContent = text;
  retryButton.hidden = state !== "error";
}

function render() {
  const from = fromSelect.value;
  const to = toSelect.value;
  const amount = readAmount();

  amountInput.setAttribute("aria-invalid", String(amount === null));
  amountError.textContent = amount === null ? "Enter a number, such as 250 or 99.50." : "";

  if (request.status === "loading") {
    show(
      "loading",
      "Loading exchange rates",
      request.slow
        ? "This is taking longer than usual. Still waiting for the rate service."
        : "Getting the latest rates."
    );
    return;
  }

  if (request.status === "error") {
    show("error", "Exchange rates could not be loaded", request.message);
    return;
  }

  // The request worked. A missing currency is a gap in the data, not a fault.
  const missing = [...new Set([from, to])].filter((code) => !request.rates.has(code));
  if (missing.length > 0) {
    const names = missing.map((code) => `${CURRENCIES[code]} (${code})`).join(" or ");
    show(
      "empty",
      `No rate available for ${from} to ${to}`,
      `The rates loaded, but the European Central Bank does not publish one for the ${names}. Choose another currency.`
    );
    return;
  }

  if (amount === null) {
    show("invalid", "Enter an amount to convert", "");
    return;
  }

  // Every rate is per euro, so divide to get the rate between two currencies
  const rate = request.rates.get(to) / request.rates.get(from);
  show(
    "success",
    formatMoney(amount * rate, to),
    `1 ${from} = ${formatRate(rate)} ${to}. Rate from ${formatDate(request.date)}.`
  );
}

for (const select of [fromSelect, toSelect]) {
  for (const [code, name] of Object.entries(CURRENCIES)) {
    select.add(new Option(`${code} - ${name}`, code));
  }
}
fromSelect.value = "INR";
toSelect.value = demo === "empty" ? "LKR" : "USD";

form.addEventListener("input", render);
form.addEventListener("submit", (event) => event.preventDefault());

swapButton.addEventListener("click", () => {
  [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
  render();
});

retryButton.addEventListener("click", () => {
  // The button is about to be hidden, so move focus somewhere that stays
  result.focus();
  loadRates();
});

// Mark the demo link for the current state
for (const link of document.querySelectorAll("nav a")) {
  const linkDemo = new URL(link.href).searchParams.get("demo");
  if (linkDemo === demo) {
    link.setAttribute("aria-current", "page");
  }
}

loadRates();