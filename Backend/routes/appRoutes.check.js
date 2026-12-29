// Run: node routes/appRoutes.check.js  (no database or network needed)
// The app download: whole file, part of it (resumed download), HEAD, version, storage down.
const assert = require("assert");
const { Readable } = require("stream");
const express = require("express");
const storage = require("../services/storageService");

const FILE = Buffer.from("pretend-this-is-an-apk");
storage.getAppRelease = async () => ({ version: "1.0.3", versionCode: 4 });
storage.openAppInstaller = async (range) => {
  const m = /^bytes=(\d+)-$/.exec(range || "");
  const part = m ? FILE.subarray(Number(m[1])) : FILE;
  return {
    Body: Readable.from([part]),
    ContentLength: part.length,
    ETag: '"x"',
    ...(m && { ContentRange: `bytes ${m[1]}-${FILE.length - 1}/${FILE.length}` }),
  };
};
const app = express().use(["/app", "/api/app"], require("./appRoutes"));
const server = app.listen(0, async () => {
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    let res = await fetch(`${base}/app`);
    assert.strictEqual(res.status, 200);
    assert.match(res.headers.get("content-disposition"), /BuzingBee\.apk/);
    assert.strictEqual(await res.text(), String(FILE));

    res = await fetch(`${base}/app`, { headers: { Range: "bytes=8-" } });
    assert.strictEqual(res.status, 206);
    assert.strictEqual(await res.text(), String(FILE.subarray(8)));

    res = await fetch(`${base}/app`, { method: "HEAD" });
    assert.strictEqual(res.headers.get("content-length"), String(FILE.length));

    res = await fetch(`${base}/api/app/version`);
    assert.deepStrictEqual(await res.json(), { success: true, version: "1.0.3", versionCode: 4 });

    storage.openAppInstaller = async () => {
      throw new Error("storage down");
    };
    console.error = () => {};
    assert.strictEqual((await fetch(`${base}/app`)).status, 503);
    console.log("app download: all checks passed");
    process.exit(0);
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
});
