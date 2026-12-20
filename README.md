# Market Watch

A live table of Indian stocks. A NestJS server simulates the prices and streams them over WebSockets, and a React + Vite client shows them. Pick stocks in the dropdown and they appear as rows. The prices are made up, not real market data.

![Market Watch at 1440px](docs/screenshots/1440x900.png)

More screenshots, including mobile, are in [docs/screenshots](docs/screenshots).

## Running it

You need Node 22.12 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5173.

For production, the server also serves the built client, so everything is on http://localhost:3000:

```
npm run build
npm start
```

`npm test` runs the server tests (Jest) and the client tests (Vitest).

## Settings

Copy `server/.env.example` to `server/.env` to change these.

- `PORT` (3000): port for the API, the WebSocket and the built client. The Vite dev proxy expects 3000.
- `STOCK_COUNT` (25): how many stocks to simulate. 24 are real names, the rest are generated as `SIM001`, `SIM002` and so on.
- `TICK_MS` (500): how often prices move.
- `MAX_CLIENTS` (1000): how many WebSocket connections are allowed at once.

## How it works

```
simulator -> gateway -> browser socket -> price store -> cells
 (timer)    (per-client                  (outside React)  (each listens
             selection)                                    to one value)
```

On every tick the simulator (`market.service.ts`) moves about 60% of the stocks and passes on only the fields that changed. The gateway (`market.gateway.ts`) keeps a set of symbols for each connection and sends each client one message with its own stocks. Nothing about a selection is shared, so users can't affect each other.

A client sends `subscribe` and `unsubscribe` with a list of symbols. It gets a `snapshot` with full rows for newly added stocks, then `update` messages with the changes. After a dropped connection it reconnects with a growing delay and subscribes again.

In the browser, prices live in a small store (`priceStore.ts`) and not in React state. Each cell listens to one field of one stock, so when TCS's price changes, React renders that LTP cell and leaves the rest of the row alone. React state only holds the selection, the sort order and the dropdown.

To see this, open http://localhost:5173/?debug. Each cell gets an orange outline when it renders. Volume cells light up often even when the text looks the same, because the volume did change but is shown rounded to `12.5M`.

## Why I did it this way

- **Raw WebSockets over Socket.IO.** I only needed two messages in and a few out. The browser has `WebSocket` built in, so the client needs no extra library.
- **Sending only changed fields.** Most fields, like the 52-week range, rarely change, so there is no point in sending them twice a second.
- **Stringifying once per stock.** The gateway turns each changed stock into JSON once per tick and joins the pieces for each client. More users means more sends, but not more `JSON.stringify` calls.
- **Slow clients.** If a client has more than 1 MB waiting, the server skips it and sends full rows once it has caught up, so one bad connection doesn't fill up memory.
- **A store with per-cell listeners.** With prices in React state, every tick would re-render the table and rely on memo checks to stop it. With `useSyncExternalStore`, a cell that didn't change is never asked.
- **Applying updates once per animation frame.** Updates for the same stock are merged until the next frame. Hidden tabs get no frames, so they don't pile up work either.
- **Re-sorting once a second.** When sorted by LTP or change %, re-sorting on every tick made rows hard to follow.
- **No table library.** It's a plain `<table>` with `position: sticky` on the first three columns and the header.
- **Tailwind for styling.** The design's colors are in one `@theme` block in `index.css`, and the sizes sit next to the markup. Only the scrollbar still needs plain CSS.

## Load test

`npm run load-test -w server -- --clients 200` opens that many clients, each following 5 to 10 random stocks for 30 seconds. I ran the clients and the production server on the same machine:

| Clients | Messages/sec | Average delay | Max delay | Errors | Disconnects | Wrong stocks |
| ------- | ------------ | ------------- | --------- | ------ | ----------- | ------------ |
| 50      | 98           | 2.9 ms        | 9 ms      | 0      | 0           | 0            |
| 200     | 399          | 5.3 ms        | 12 ms     | 0      | 0           | 0            |
| 500     | 998          | 7.4 ms        | 19 ms     | 0      | 0           | 0            |

"Wrong stocks" counts rows a client received without asking for them. The raw output is in [docs/load-test.txt](docs/load-test.txt).

## Assumptions

- The first 9 stocks start with the values from the design and are selected on the first visit. After that the selection is saved in localStorage.
- The design shows 9 rows but only 5 selected stocks (3 chips and "+2"). My count always matches the rows, so it shows "+6".
- The design has an empty column between Change % and Day High. I kept it.
- The design's scrollbar suggests more columns to the right, so I added Open, Prev Close, Bid and Ask.
- Inter is a bit wider than the font in the design, so the table text is about 1px smaller to line up.
- The header clock uses the visitor's local time.
- One client can follow up to 100 stocks.
- `Stock` is defined in both `server/src/types.ts` and `client/src/types.ts`. A shared package felt like too much for one small type.

## With more time

- Put Redis pub/sub behind the gateway so several servers can share one price feed.
- Try a binary message format and measure whether it's worth it.
- Only render the visible rows, which would matter with hundreds of selected stocks.
- Turn my manual browser checks into Playwright tests in the repo.
