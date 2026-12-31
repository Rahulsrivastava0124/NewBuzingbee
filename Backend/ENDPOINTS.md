# API Endpoints

Base URL (local): `http://localhost:3000`

## 1) Health Check

- **Method:** `GET`
- **Path:** `/health`
- **Description:** Check server status.

### Success Response (200)

```json
{
  "status": "OK",
  "message": "Server is running",
  "timestamp": "2026-03-09T10:00:00.000Z",
  "uptime": 123.45
}
```

---

## 2) Admin Login

- **Method:** `POST`
- **Path:** `/api/admin/login`
- **Description:** Login as admin.

### Request Body

```json
{
  "username": "admin",
  "password": "admin123"
}
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Login successful",
  "token": "<jwt_token>",
  "data": {
    "id": "<admin_id>",
    "username": "admin",
    "email": "admin@example.com"
  }
}
```

### Error Responses

- `400`: Username and password are required
- `401`: Invalid username or password
- `500`: Server error

---

## 3) Admin Register

- **Method:** `POST`
- **Path:** `/api/admin/register`
- **Description:** Create a new admin account. **Requires an admin token** (`Authorization: Bearer <token>`).

### Request Body

```json
{
  "username": "admin2",
  "email": "admin2@example.com",
  "password": "StrongPass@123"
}
```

### Success Response (201)

```json
{
  "success": true,
  "message": "Admin registered successfully",
  "data": {
    "id": "<admin_id>",
    "username": "admin2",
    "email": "admin2@example.com"
  }
}
```

### Error Responses

- `400`: Missing fields / weak password / invalid username
- `409`: Username or email already exists
- `429`: Too many requests
- `500`: Server error

---

## 4) Add Blog

- **Method:** `POST`
- **Path:** `/api/blog/add`
- **Description:** Create a new blog post.

### Headers

- `Authorization: Bearer <jwt_token>`

### Request Body

```json
{
  "title": "My First Blog",
  "content": "This is blog content.",
  "author": "Rahul",
  "category": "General",
  "tags": ["tech", "news"],
  "image": "https://example.com/image.jpg",
  "status": "draft"
}
```

### Required Fields

- `title`
- `content`
- `author`

### Success Response (201)

```json
{
  "success": true,
  "message": "Blog added successfully",
  "data": {
    "_id": "<blog_id>",
    "title": "My First Blog"
  }
}
```

### Error Responses

- `400`: Title, content, and author are required
- `401`: Unauthorized / invalid token
- `500`: Failed to add blog

---

## 5) Get All Blogs

- **Method:** `GET`
- **Path:** `/api/blog/all`
- **Description:** Fetch all blogs sorted by latest first.

### Success Response (200)

```json
{
  "success": true,
  "count": 1,
  "data": []
}
```

### Error Response

- `500`: Failed to fetch blogs

---

## 6) Finance (admin only)

All routes need `Authorization: Bearer <token>` and live under `/api/finance`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/summary` | Wallet balance, invoiced, received, outstanding, 6-month series |
| GET / POST | `/clients` | List (with billing totals) / create client |
| PUT / DELETE | `/clients/:id` | Update / delete (blocked while the client has invoices) |
| GET / POST | `/invoices` | List (`status`, `client`, `search`) / create |
| GET / PUT / DELETE | `/invoices/:id` | Detail with payments / edit / delete |
| POST | `/invoices/:id/payments` | Record a payment (credits the wallet) |
| GET | `/payments` | Payment history (`client`, `invoice`, `method`, `from`, `to`) |
| DELETE | `/payments/:id` | Remove a payment (recalculates the invoice) |
| GET / POST | `/expenses` | List / create (debits the wallet) |
| PUT / DELETE | `/expenses/:id` | Update / delete (ledger stays in sync) |
| GET / POST / DELETE | `/expenses/:id/invoice` | View / upload (multipart field `invoice`: PDF, PNG, JPEG or WebP, max 8 MB) / remove the invoice file |
| GET / POST | `/wallet` | Ledger with running balance / manual credit or debit |
| DELETE | `/wallet/:id` | Delete a manual entry |

## 6b) Sales CRM (`/api/leads`)

The people of a CRM client, each by their role's permissions (`leads.*`). BuzingBee's own office has no leads: its accounts get 403 here, whatever was saved on them before. A website enquiry becomes a lead in BuzingBee's own CRM account.

Who gets a new lead: the person chosen for it; else, in turn, the people of its services (`products[].people` in `PUT /api/leads/options`); else whoever added it (a website enquiry: nobody). A telecaller's own additions stay theirs. Fields marked `required` are asked for in `POST /api/leads` only from the CRM's own forms, never in imports, the app or enquiries.

| Method | Path | Purpose |
| --- | --- | --- |
| GET / POST | `/` | List (`temperature`, `stage`, `owner` (as the owner or the second person), `dealStatus`, `followUp=due`) / create |
| GET | `/stats/weekly` | This week's numbers against the sales targets (`owner`) |
| PUT | `/view` | The signed-in person's own stage arrows: `{ order, hidden, board, own }` (read back in `/api/admin/profile` as `leadView`) |
| GET / PUT | `/:id` | Detail with activity log / edit. `owner` and `partner` (a second person, `""` takes them off) need `assign.update`; both see the lead, reports count it for the owner |
| DELETE | `/:id` | Delete (super admin and admins) |
| POST | `/:id/activities` | Log a call/message/email/conversation/meeting/note; moves the follow-up along the cadence |
| DELETE | `/:id/activities/:activityId` | Remove an entry (its author or an admin) |

## 6c) A client's own WhatsApp (`/api/crm/whatsapp`)

Each client joins their own numbers, one or more, through Meta's window (Embedded Signup) and makes their own templates. Meta's
token is kept encrypted and never returned. Needs the `META_*` settings of `.env.example`; without them `GET /` says `available: false`.

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/` | `whatsapp.read` | `accounts`: every number, its quality and limit, the main one first. `account` is the main one: templates, new chats, campaigns and the automatic message are its. An answer goes from the number the customer wrote to |
| PUT | `/numbers/:id/main` | `whatsapp.update` | Make it the main one |
| GET | `/numbers/:id/health` | `whatsapp.read` | Whether Meta lets it send: `state` (`AVAILABLE`, `LIMITED`, `BLOCKED`) and `problems` with how to fix them |
| GET / PUT | `/numbers/:id/profile` | `whatsapp.read` / `.update` | What customers see: about, address, description, email, two websites, industry. PUT is a form, with `photo` (JPG or PNG, 5 MB) |
| DELETE | `/numbers/:id` | `whatsapp.update` | Disconnect it |
| POST | `/connect` | `whatsapp.update` | `{ code, wabaId, phoneNumberId }` from Meta's window |
| POST | `/finish` | `whatsapp.update` | `{ id, pin }`: registers the number again; `pin` when it already has a two-step PIN |
| GET / POST | `/templates` | `templates.read` / `.create` | List / send a new one to Meta for approval |
| DELETE | `/templates/:id` | `templates.delete` | Deletes it at Meta too |
| PUT | `/welcome` | `whatsapp.update` | The message a new lead gets by itself: `{ on, templateId, sources, fills: [{ part, name, from, text }] }`, `from` is `name`, `product`, `person` or `text` |
| GET / PUT | `/wallet` | `whatsapp.update` | About what is `left` in their Meta wallet (`null` until they write it). PUT `{ amount }`: what Meta shows now; each charged message after it is taken off (`services/whatsappWallet.js`, where Meta's rates are) |
| GET | `/chats` | `messages.read` | Everyone they talk with, the latest first. Not those who only got an offer |
| GET | `/chats/:phone` | `messages.read` | One chat, its lead, and `openUntil`: until when it can be answered in their own words |
| POST | `/messages` | `messages.create` | Send a template `{ phone, templateId, header, body }`, or words `{ phone, text }` within 24 hours of the customer's last message |

The automatic message (`welcomeLead`, `services/whatsappSend.js`) goes once to each number, when a lead is added in the CRM, in the
app or from the website, on Boost Up and Grow (after its code, where one is asked for). Not to a file's leads, ones over an hour old, closed ones or "do not
contact". A new way for leads to come in calls `welcomeLead(lead)` after saving.

### Campaigns (`/api/crm/campaigns`)

One template to many leads, in the Grow plan (`needsPlan`, `services/crmPlans.js`). Those already made can be seen, stopped and deleted on any plan.

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/` | `campaigns.read` | `{ included, connected, campaigns }`, each with its counts |
| GET | `/:id` | `campaigns.read` | One, with what became of each message |
| POST | `/count` | `campaigns.create` or `.update` | `{ audience }` → how many get it, and who is left out and why |
| POST / PUT | `/`, `/:id` | `campaigns.create` / `.update` | `{ name, templateId, audience: { stages, sources, products, days }, fills, when: "draft" \| "now" \| "later", sendAt }` |
| POST | `/:id/stop`, `/:id/resume` | `campaigns.update` | Stop (a scheduled one becomes a draft) / send to the rest |
| DELETE | `/:id` | `campaigns.delete` | Delete |

Sent by the minute timer (`services/whatsappCampaigns.js`), 9 am to 8 pm India time. The rules no client can switch off are in
`services/whatsappOffers.js`: only leads with `offers.yes` (`PUT /api/leads/:id` with `{ offers: { yes, how } }`), never after they
wrote STOP, and at most 2 in 7 days for one number.

`GET|POST /api/hooks/whatsapp` is for Meta only: message statuses, replies and account news, checked by Meta's signature.

## 6d) Facebook and Instagram ad leads (`/api/crm/facebook`)

A client joins their Facebook Pages through Meta's window; each form filled in on their ads becomes a lead
(`services/facebookLeads.js`). Needs `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` and `META_LEADS_CONFIG_ID`;
without them `GET /` says `signup: null`.

| Method | Path | Permission | Purpose |
| --- | --- | --- | --- |
| GET | `/` | `leadAds.read` | The Pages, their state and how many leads each brought. Asks Meta whether they still work |
| POST | `/connect` | `leadAds.update` | `{ code }` from Meta's window: every Page ticked there. Again = a new key, and the leads missed meanwhile |
| PUT | `/:id` | `leadAds.update` | `{ service }`: the product its leads want when the form doesn't say; it decides whose they are |
| DELETE | `/:id` | `leadAds.update` | Disconnect; the leads stay |

`GET|POST /api/hooks/facebook` is for Meta only (Webhooks > Page > `leadgen`), checked by Meta's signature. One of Meta's leads comes in
once, also after it was deleted here. Someone with an open lead gets a note on it, not a second lead. A question named like one of the
client's own fields fills it; every answer is in the note. The source is "Facebook ads". `checkPages` (every minute, `index.js`) looks at
each Page once a day for missed leads, hourly while something is wrong; the owner gets a push when a Page stops.

## 7) Email and company settings (admin only)

Outgoing email is configured in the database, not in `.env`. Use the admin
panel (Settings > Email) or these endpoints:

- `GET /api/settings` - company details and the saved SMTP settings (the password is never returned, only `passSet`).
- `PUT /api/settings/company` - save company details.
- `POST /api/settings/company/logo` / `DELETE /api/settings/company/logo` - upload or remove the logo.
- `PUT /api/settings/smtp` - save host, port, secure, user, from and password; the connection is checked straight away.
- `POST /api/settings/smtp/test` with `{ "to": "you@example.com" }` - sends a test email.
- `GET /api/admin/smtp/status` - re-checks the saved SMTP login.

---

## First admin account

On first start with an empty database the API creates one admin from these
environment variables (all three are required in production):

- `DEFAULT_ADMIN_USERNAME`
- `DEFAULT_ADMIN_EMAIL`
- `DEFAULT_ADMIN_PASSWORD`

There are no built-in credentials. Registering further admins
(`POST /api/admin/register`) requires an existing admin's token.

## Environment

See `.env.example` for every setting. In production (`NODE_ENV=production`)
the server refuses to start without `MONGO_URI` and a `JWT_SECRET` of at least
32 characters, and hides internal error details from API responses.

**Two databases.** `MONGO_URI` is BuzingBee's own (website, finance, office people). `CRM_MONGO_URI`
is the CRM's: every client's people, leads, calls, phones, settings and bills. Without it both are
in the first one; an address without a database's name opens `buzingbee_crm`. `utils/databases.js` opens them and `utils/tenant.js` picks one per request
(`crmModel`, `sharedModel`). `node utils/moveCrm.js` counts what is not in the CRM's yet, `--apply`
copies it; it deletes nothing and can run again.

## Security behaviour

- **Drafts are private.** `GET /api/blog`, `/api/blog/all`, `/api/blog/:id`, `/api/blog/slug/:slug` and the case-study equivalents return only `published` items unless a valid admin token is sent; unpublished items answer `404`.
- **Admin tokens are checked against the database**, so a deleted admin loses access within about a minute.
- **Public input is validated**: enquiry and analytics fields must be plain text within length limits (HTML is stripped); a hidden `website` field is treated as a bot trap.
- **Rich text** (blog and case-study HTML) is sanitized on save.
- **Uploads** are checked by file content (PNG, JPEG, WebP, GIF), not just the declared type.
- **Rate limits:** login, password reset and enquiry submission are tightly limited; the analytics tracker allows 60 events per minute per IP; the whole API has a 600 requests per minute per-IP ceiling.
- **Audit log:** `GET /api/admin/audit-log?page=&limit=&action=` lists admin changes and sign-ins (admin only; kept about 6 months).
- **Bot protection:** when `TURNSTILE_SECRET_KEY` is set, `POST /api/enquiries/submit` requires a valid Cloudflare Turnstile `captchaToken` in the body.
