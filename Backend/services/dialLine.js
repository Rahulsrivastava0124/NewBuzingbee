// The line between the website's Call button and a phone. The field app keeps one request
// open here (GET /mobile/dial/next); pressing Call answers it, the phone says it is going to
// call (or why it can't), and only then does the website say "Calling".
// ponytail: kept in memory, so the API must run as one process; move to Redis pub/sub for more.
const { randomUUID } = require("crypto");

const T = {
  hold: 45_000, // how long a phone's request stays open; under the usual 60 s proxy limit
  gap: 4_000, // a phone that just closed one request gets this long to open the next
  answer: 8_000, // how long a phone has to say it is calling
};

const waiting = new Map(); // deviceId -> { adminId, give }
const asked = new Map(); // dial id -> { deviceId, answer }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A phone waits for a number to call. onGone(fn): fn runs when its connection drops.
const waitForDial = (deviceId, adminId, onGone = () => {}) =>
  new Promise((resolve) => {
    waiting.get(deviceId)?.give(null); // the same phone asking again replaces its old request
    const give = (dial) => {
      clearTimeout(timer);
      if (waiting.get(deviceId) === line) waiting.delete(deviceId);
      resolve(dial);
    };
    const line = { adminId, give };
    const timer = setTimeout(give, T.hold, null);
    waiting.set(deviceId, line);
    onGone(() => give(null));
  });

// Ring one phone of this person: deviceId if they are tied to one, else the phone that asked last.
// Returns "calling", "busy", "permission", "no_phone" (none connected) or "no_answer".
const ring = async (adminId, deviceId, dial) => {
  const find = () =>
    [...waiting].filter(([id, w]) => w.adminId === adminId && (!deviceId || id === deviceId)).at(-1);
  let found = find();
  for (let waited = 0; !found && waited < T.gap; waited += 200) {
    await sleep(200);
    found = find();
  }
  if (!found) return "no_phone";
  const id = randomUUID();
  return new Promise((resolve) => {
    const answer = (said) => {
      clearTimeout(timer);
      asked.delete(id);
      resolve(said);
    };
    const timer = setTimeout(answer, T.answer, "no_answer");
    asked.set(id, { deviceId: found[0], answer });
    found[1].give({ ...dial, id });
  });
};

// The phone's word on a dial. False = too late or not its dial: it must not call.
const answerDial = (deviceId, id, said) => {
  const a = asked.get(id);
  if (!a || a.deviceId !== deviceId) return false;
  a.answer(said);
  return true;
};

module.exports = { waitForDial, ring, answerDial, T };
