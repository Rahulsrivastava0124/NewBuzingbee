#!/usr/bin/env node
/*
 * One-time setup for the home page reviews (lib/googleReviews.ts): signs in to Google as the
 * Business Profile owner and prints the values to put in .env.local (and the live server's env).
 *
 *   1. In Google Cloud (the project whose Business Profile API access Google approved), create an
 *      OAuth client of type "Desktop app", and put its ID and secret in .env.local:
 *        GBP_CLIENT_ID=...
 *        GBP_CLIENT_SECRET=...
 *   2. Run:  npm run gbp:auth
 *   3. Open the link it prints, sign in with the Google account that manages the BuzingBee listing,
 *      and allow access. The script then prints GBP_REFRESH_TOKEN, GBP_ACCOUNT_ID and GBP_LOCATION_ID.
 *
 * Uses only Node built-ins. The refresh token is printed to this terminal only; keep it secret.
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";

// read GBP_CLIENT_ID / GBP_CLIENT_SECRET from the environment or .env.local
const env = { ...process.env };
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !env[m[1]]) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const clientId = env.GBP_CLIENT_ID;
const clientSecret = env.GBP_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error("Set GBP_CLIENT_ID and GBP_CLIENT_SECRET in .env.local first (an OAuth client of type Desktop app).");
  process.exit(1);
}

const PORT = 53682;
const redirectUri = `http://127.0.0.1:${PORT}/callback`;
const state = randomBytes(16).toString("hex");
const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/business.manage",
    access_type: "offline", // gives a refresh token
    prompt: "consent", // makes Google return the refresh token even on a repeat sign-in
    state,
  });

async function getJson(url, token) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${await res.text()}`);
  return res.json();
}

async function finish(code) {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok || !tokens.refresh_token) throw new Error(`Token exchange failed: ${JSON.stringify(tokens)}`);

  console.log("\nSigned in. Add these to .env.local (and to the live server's environment):\n");
  console.log(`GBP_REFRESH_TOKEN=${tokens.refresh_token}`);

  // list the accounts and locations this Google account manages, to pick the BuzingBee listing
  try {
    const { accounts = [] } = await getJson("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", tokens.access_token);
    const found = [];
    for (const a of accounts) {
      const { locations = [] } = await getJson(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations?readMask=name,title&pageSize=100`,
        tokens.access_token,
      );
      for (const l of locations) found.push({ account: a.name.split("/")[1], location: l.name.split("/")[1], title: l.title, owner: a.accountName });
    }
    if (found.length === 1) {
      console.log(`GBP_ACCOUNT_ID=${found[0].account}`);
      console.log(`GBP_LOCATION_ID=${found[0].location}`);
      console.log(`\n(${found[0].title})`);
    } else if (found.length > 1) {
      console.log("\nThis account manages several listings; use the IDs of the BuzingBee one:\n");
      for (const f of found) console.log(`  ${f.title}  (account: ${f.owner})\n    GBP_ACCOUNT_ID=${f.account}\n    GBP_LOCATION_ID=${f.location}`);
    } else {
      console.log("\nNo Business Profile listings found for this Google account. Sign in with the account that manages the listing.");
    }
  } catch (err) {
    console.log(
      "\nCould not list the listings (is Business Profile API access approved and are the",
      "'My Business Account Management API' and 'My Business Business Information API' enabled?):\n",
      err.message,
    );
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", redirectUri);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const code = url.searchParams.get("code");
  if (url.searchParams.get("state") !== state || !code) {
    res.writeHead(400, { "Content-Type": "text/plain" }).end(`Sign-in failed: ${url.searchParams.get("error") ?? "bad state"}`);
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain" }).end("Done. You can close this tab and go back to the terminal.");
  try {
    await finish(code);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Open this link, sign in with the Google account that manages the BuzingBee listing, and allow access:\n");
  console.log(authUrl);
});
