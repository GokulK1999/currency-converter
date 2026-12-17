# Currency converter

Converts an amount between two currencies with daily reference rates from the European Central Bank (ECB). It shows separate loading, error and empty states.

## Built with

HTML, CSS and JavaScript. There are no frameworks, packages, API keys or environment variables. The Archivo font loads from Google Fonts, and the page uses a system font if it is unavailable.

## Run it locally

You need Git, an internet connection and a current version of Chrome, Firefox, Safari or Edge.

1. Clone this repository with the URL from the **Code** button on GitHub.
2. Open `index.html` in your browser.

There is nothing to install or build.

## See each state

No code changes are needed. Use the links under **See each state** at the bottom of the page, or add the text below to the end of the page address.

| State | Add to the address | What you should see |
| --- | --- | --- |
| Loading | `?demo=loading` | A spinner and "Loading exchange rates". After 3 seconds the text says it is taking longer than usual. |
| Error | `?demo=error` | A red panel, "Exchange rates could not be loaded", the reason and a **Try again** button. |
| Empty | `?demo=empty` | A yellow dashed panel and "No rate available for INR to LKR". |

You can also reach them without the demo links:

- **Loading:** in the browser's developer tools, open **Network**, choose a slow connection and reload.
- **Error:** load the page, choose **Offline** in the same place, then reload. This works when the page is opened from your computer, because the page itself does not need the network.
- **Empty:** on the live page, choose AED, BDT, LKR or NPR in either list.

How the demos work: the loading demo waits forever, so **Live rates** is the way out. The error demo requests a source that does not exist, so it keeps failing when you try again. The empty demo uses the real rates and only preselects LKR.

## How the states differ

- **Loading:** no answer yet.
- **Error:** the request failed. The message says what went wrong and what to do next.
- **Empty:** the request worked, but the ECB does not publish a rate for one of the currencies. Trying again would not help, so there is no retry button. The message names the missing currency and suggests choosing another.

Each state has its own title, color, border and icon, so the difference does not depend on color alone.

## Decisions

- **Data source:** the [Frankfurter API](https://frankfurter.dev/) needs no key, so no secret is sent to the browser. I limited it to ECB rates because they come from one named source with real gaps.
- **One request:** every rate is loaded once, as a value per euro. A rate between two other currencies is worked out by dividing the two. Changing a currency needs no new request, so answers cannot arrive out of order.
- **Failed responses:** `fetch` does not throw on a 404 or 500, so the code checks `response.ok`. Requests stop after 10 seconds.

## Limits

- Rates are daily reference rates, not live market prices or the rate a bank would charge.
- The list has 21 currencies. The ECB publishes some that are not included.
- Rates are not saved, so the converter does not work offline.
- There are no automated tests.