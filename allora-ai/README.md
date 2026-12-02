# Allora AI gatekeeper

Allora's AI examiner (writing and speaking marks, translation checks and the
role-play conversation) runs on Mistral Small 3.1, through Workers AI:
Cloudflare's own AI service. The app never talks to the AI directly.

It talks to this small server instead. The server counts each person's calls
and passes the allowed ones on to Workers AI. There is no API key: the server
reaches the model through a binding set in the Cloudflare dashboard, so nothing
secret sits in the app or in this code. It runs free on Cloudflare Workers.

## The limits (the numbers at the top of `worker.js`)

| Limit | Default | Why |
| --- | --- | --- |
| Calls per person per day | 20 | A person is one phone or browser. Resets at midnight, Italian time. |
| Calls per internet connection per day | 60 | Stops one person posing as many phones. A family or office shares one connection. |
| Calls by everyone together per day | 150 | Keeps everyone inside Cloudflare's free daily allowance. |

A writing mark, a speaking mark or a translation check is one call. A
role-play conversation is about eight: one per reply, plus the final report.
Calls that fail on Cloudflare's side are not counted.

## What it costs

Nothing. Workers AI gives every Cloudflare account 10,000 "neurons" (its unit
of usage) a day for free; they reset at 00:00 UTC (01:00 or 02:00 in Italy).
One call uses roughly 15 to 120 neurons depending on its length, so the free
allowance covers about 100 to 200 calls a day. On the free Workers plan, calls
past the allowance fail and nothing is charged; the app then says the AI
examiner has reached today's limit.

## Setting it up (free, about 10 minutes)

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) on the free plan.
2. **Workers & Pages → Create → Hello World.** Name it `allora-ai` and deploy.
3. **Edit code.** Replace everything with the contents of `worker.js`, then **Deploy**.
4. **Storage & Databases → D1 → Create database.** Name it `allora-usage`.
5. Back in the `allora-ai` Worker: **Settings → Bindings → Add → D1 database.**
   Variable name `DB`, database `allora-usage`. Deploy.
6. **Settings → Bindings → Add → Workers AI.** Variable name `AI`. Deploy.
7. Open the Worker's address, `https://allora-ai.<your-subdomain>.workers.dev`.
   It should show `"ok": true`, with the AI and the database connected.

The app's `AI_ENDPOINT` (in `cils-app-src/src/app.js`) is that address.

An earlier version called Mistral's own API with a key kept as the secret
`MISTRAL_API_KEY`. It is no longer used: delete it under **Settings →
Variables and Secrets**, and revoke the key in Mistral's console.

## Changing a limit

Edit the number at the top of `worker.js` in the Cloudflare editor and deploy.
The app reads each person's remaining calls from the server, so it needs no update.

## What it stores

Only call counts for the current day: a random id per phone or browser, and a
one-way hash of the internet connection that changes every day. Earlier days'
counts are deleted automatically. The text people send for marking passes
through to Workers AI, which keeps it only while answering and does not use it
to train models; it is not kept here either. The app's welcome screen says so.
