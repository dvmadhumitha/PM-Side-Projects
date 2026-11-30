# Allora AI gatekeeper

Allora's AI examiner (writing and speaking marks, translation checks and the
role-play conversation) runs on Mistral. The Mistral key must never sit inside
the app, because the app's code is public: anyone could copy it out and use it.

So the app talks to this small server instead. The server keeps the key as a
secret, counts each person's calls, and passes allowed requests on to Mistral.
It runs free on Cloudflare Workers.

## The limits (the numbers at the top of `worker.js`)

| Limit | Default | Why |
| --- | --- | --- |
| Calls per person per day | 20 | A person is one phone or browser. Resets at midnight, Italian time. |
| Calls per internet connection per day | 100 | Stops one person posing as many phones. A family or office shares one connection. |
| Calls by everyone together per day | 1,000 | The ceiling on the Mistral bill. |

A writing mark, a speaking mark or a translation check is one call. A
role-play conversation is about eight: one per reply, plus the final report.
Calls that fail on Mistral's side are not counted.

## Setting it up (free, about 10 minutes)

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com/sign-up) on the free plan.
2. **Workers & Pages → Create → Hello World.** Name it `allora-ai` and deploy.
3. **Edit code.** Replace everything with the contents of `worker.js`, then **Deploy**.
4. **Storage & Databases → D1 → Create database.** Name it `allora-usage`.
5. Back in the `allora-ai` Worker: **Settings → Bindings → Add → D1 database.**
   Variable name `DB`, database `allora-usage`. Deploy.
6. **Settings → Variables and Secrets → Add.** Type **Secret**, name
   `MISTRAL_API_KEY`, value: your Mistral API key (console.mistral.ai → API Keys). Deploy.
7. Open the Worker's address, `https://allora-ai.<your-subdomain>.workers.dev`.
   It should show `"ok": true`, with the key set and the database connected.

The app's `AI_ENDPOINT` (in `cils-app-src/src/app.js`) is that address.

## Changing a limit

Edit the number at the top of `worker.js` in the Cloudflare editor and deploy.
The app reads each person's remaining calls from the server, so it needs no update.

## What it stores

Only call counts for the current day: a random id per phone or browser, and a
one-way hash of the internet connection that changes every day. Earlier days'
counts are deleted automatically. The text people send for marking passes
through to Mistral and is not kept here; the app's welcome screen says so.
