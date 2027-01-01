const path = require("path");
const {
  S3Client,
  PutObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

let r2Client = null;

const normalizeUrl = (value = "") => String(value).replace(/\/$/, "");

const pickFirst = (...values) => values.find((v) => String(v || "").trim());

const isR2DevPublicEndpoint = (value = "") => {
  const endpoint = normalizeUrl(value).toLowerCase();
  return endpoint.includes(".r2.dev");
};

const getR2Bucket = () =>
  String(
    pickFirst(
      process.env.R2_BUCKET_NAME,
      process.env.R2_BUCKET,
      process.env.AWS_S3_BUCKET,
      process.env.AWS_BUCKET_NAME,
    ) || "",
  ).trim();

// Call recordings and chat files: a bucket with no public address. Unset, they stay in the one above
const getPrivateBucket = () => String(process.env.R2_PRIVATE_BUCKET_NAME || "").trim() || getR2Bucket();

const getR2AccessKeyId = () =>
  String(
    pickFirst(process.env.R2_ACCESS_KEY_ID, process.env.AWS_ACCESS_KEY_ID) ||
      "",
  ).trim();

const getR2SecretAccessKey = () =>
  String(
    pickFirst(
      process.env.R2_SECRET_ACCESS_KEY,
      process.env.AWS_SECRET_ACCESS_KEY,
    ) || "",
  ).trim();

const getR2ApiEndpoint = () => {
  const explicitApiEndpoint = normalizeUrl(
    pickFirst(process.env.R2_S3_ENDPOINT, process.env.AWS_ENDPOINT_URL_S3),
  );
  if (explicitApiEndpoint) return explicitApiEndpoint;

  const endpoint = normalizeUrl(process.env.R2_ENDPOINT);
  if (endpoint && !isR2DevPublicEndpoint(endpoint)) return endpoint;

  const accountId = String(process.env.R2_ACCOUNT_ID || "").trim();
  if (!accountId) return "";

  return `https://${accountId}.r2.cloudflarestorage.com`;
};

const getR2PublicBaseUrl = () => {
  const explicitPublicBase = normalizeUrl(process.env.R2_PUBLIC_BASE_URL);
  if (explicitPublicBase) return explicitPublicBase;

  const endpoint = normalizeUrl(process.env.R2_ENDPOINT);
  if (endpoint) return endpoint;

  const apiEndpoint = getR2ApiEndpoint();
  const bucket = getR2Bucket();
  if (!apiEndpoint || !bucket) return "";

  return `${apiEndpoint}/${bucket}`;
};

const isR2Configured = () => {
  return Boolean(
    getR2Bucket() &&
    getR2ApiEndpoint() &&
    getR2AccessKeyId() &&
    getR2SecretAccessKey(),
  );
};

const getMissingR2ConfigFields = () => {
  const missing = [];
  if (!getR2ApiEndpoint()) missing.push("R2_S3_ENDPOINT or R2_ACCOUNT_ID");
  if (!getR2Bucket()) missing.push("R2_BUCKET_NAME");
  if (!getR2AccessKeyId()) missing.push("R2_ACCESS_KEY_ID");
  if (!getR2SecretAccessKey()) missing.push("R2_SECRET_ACCESS_KEY");
  return missing;
};

const getR2Client = () => {
  if (r2Client) return r2Client;

  r2Client = new S3Client({
    region: "auto",
    endpoint: getR2ApiEndpoint(),
    forcePathStyle: true,
    credentials: {
      accessKeyId: getR2AccessKeyId(),
      secretAccessKey: getR2SecretAccessKey(),
    },
  });

  return r2Client;
};

const createObjectKey = (file, folder = "blogs", prefix = "blog") => {
  const ext = path.extname(file?.originalname || "").toLowerCase() || ".jpg";
  const safeFolder = String(folder || "blogs").replace(/^\/+|\/+$/g, "");
  return `${safeFolder}/${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
};

const readFileBody = async (file) => {
  if (file?.buffer) return file.buffer;
  return null;
};

const getPublicUrl = (key) => {
  const baseUrl = getR2PublicBaseUrl();
  return `${baseUrl}/${key}`;
};

const getR2StatusSummary = () => ({
  configured: isR2Configured(),
  bucket: getR2Bucket() || "",
  apiEndpoint: getR2ApiEndpoint() || "",
  publicBaseUrl: getR2PublicBaseUrl() || "",
  missing: getMissingR2ConfigFields(),
});

const checkR2Connection = async () => {
  const summary = getR2StatusSummary();

  if (!summary.configured) {
    return {
      ...summary,
      connected: false,
      message: `Missing config: ${summary.missing.join(", ")}`,
    };
  }

  try {
    await getR2Client().send(
      new HeadBucketCommand({
        Bucket: getR2Bucket(),
      }),
    );

    return {
      ...summary,
      connected: true,
      message: "R2 bucket reachable",
    };
  } catch (error) {
    return {
      ...summary,
      connected: false,
      message: error?.message || "Unknown R2 error",
      code: error?.code || error?.name || "R2_ERROR",
    };
  }
};

const uploadBlogImageAndGetUrl = async (_req, file) => {
  if (!file) return "";

  if (!isR2Configured()) {
    const missing = getMissingR2ConfigFields();
    throw new Error(
      `R2 is not configured. Missing: ${missing.join(", ")}. Set R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and either R2_S3_ENDPOINT or R2_ACCOUNT_ID.`,
    );
  }

  const body = await readFileBody(file);
  if (!body) return "";

  const key = createObjectKey(file, "blogs");

  const command = new PutObjectCommand({
    Bucket: getR2Bucket(),
    Key: key,
    Body: body,
    ContentType: file.mimetype || "application/octet-stream",
  });

  try {
    await getR2Client().send(command);
  } catch (error) {
    const msg = String(error?.message || "");
    if (msg.includes("handshake failure") || error?.code === "EPROTO") {
      throw new Error(
        "R2 TLS handshake failed. Use a valid S3 API endpoint (R2_S3_ENDPOINT or R2_ACCOUNT_ID) and keep R2_ENDPOINT/R2_PUBLIC_BASE_URL for public URL only.",
      );
    }
    throw error;
  }

  return getPublicUrl(key);
};

// Company logo. Uses R2 when configured; otherwise a small logo is returned as
// a data URL so branding still works on installs without object storage.
const INLINE_LOGO_MAX_BYTES = 512 * 1024;

const uploadLogoAndGetUrl = async (file) => {
  if (!file?.buffer) return "";

  if (!isR2Configured()) {
    if (file.buffer.length > INLINE_LOGO_MAX_BYTES) {
      const tooBig = new Error(
        "Object storage (R2) is not configured, so the logo must be under 512 KB.",
      );
      tooBig.status = 400;
      throw tooBig;
    }
    return `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
  }

  const key = createObjectKey(file, "branding", "logo");
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getR2Bucket(),
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype || "application/octet-stream",
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return getPublicUrl(key);
};

// A file someone outside the panel must fetch (e.g. the invoice PDF WhatsApp sends).
// The key holds a random part, so the link can't be guessed from the invoice number.
const uploadSharedFile = async (buffer, folder, fileName, contentType) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  const safeName = String(fileName || "file").replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `${folder}/${require("crypto").randomUUID()}/${safeName}`;
  await getR2Client().send(
    new PutObjectCommand({ Bucket: getR2Bucket(), Key: key, Body: buffer, ContentType: contentType }),
  );
  return getPublicUrl(key);
};

// A file only our own server hands out, such as a photo from a customer's chat. Its key is never sent out
const savePrivateFile = async (key, buffer, contentType) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  await getR2Client().send(new PutObjectCommand({ Bucket: getPrivateBucket(), Key: key, Body: buffer, ContentType: contentType }));
};
const readPrivateFile = async (key) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  const { Body } = await getR2Client().send(new GetObjectCommand({ Bucket: getPrivateBucket(), Key: key }));
  return Buffer.from(await Body.transformToByteArray());
};

// The field app's installer: one fixed key, replaced by each release and handed out by
// routes/appRoutes.js. Its version travels with the file, so the two can never disagree.
const APP_KEY = "app/BuzingBee.apk";
const uploadAppInstaller = async (buffer, { version, versionCode }) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: getR2Bucket(),
      Key: APP_KEY,
      Body: buffer,
      ContentType: "application/vnd.android.package-archive",
      ContentDisposition: 'attachment; filename="BuzingBee.apk"',
      CacheControl: "no-cache",
      Metadata: { version, versioncode: String(versionCode) },
    }),
  );
};
const getAppRelease = async () => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  const { Metadata } = await getR2Client().send(new HeadObjectCommand({ Bucket: getR2Bucket(), Key: APP_KEY }));
  return { version: Metadata?.version || "", versionCode: Number(Metadata?.versioncode) || 0 };
};
const openAppInstaller = async (range) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  return getR2Client().send(new GetObjectCommand({ Bucket: getR2Bucket(), Key: APP_KEY, Range: range }));
};

// ---- Presigned uploads (field app: direct-to-R2, server never proxies bytes) ----
// The caller declares a kind; the server owns the key and the content rules, so
// a client can never choose where its object lands or overwrite someone else's.
const S3_UNCONFIGURED = () => {
  const e = new Error(
    `Object storage (R2) is not configured. Missing: ${getMissingR2ConfigFields().join(", ")}.`,
  );
  e.status = 503;
  return e;
};
const bad = (message) => Object.assign(new Error(message), { status: 400 });

const EXT_BY_TYPE = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/amr": "amr",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

const UPLOAD_KINDS = {
  recording: {
    folder: "recordings",
    maxBytes: 50 * 1024 * 1024,
    types: Object.keys(EXT_BY_TYPE),
  },
};

const extFor = (contentType) => EXT_BY_TYPE[contentType] || "bin";

// Build the object key the client will PUT to. `scope` groups by admin so keys
// are tidy and listable per user; `ref` is a stable id (the CallRecord id).
const buildUploadKey = (kind, scope, ref, contentType) => {
  const rule = UPLOAD_KINDS[kind];
  const safeScope = String(scope || "misc").replace(/[^a-zA-Z0-9_-]/g, "");
  const safeRef = String(ref || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "");
  return `${rule.folder}/${safeScope}/${safeRef}.${extFor(contentType)}`;
};

// Returns { key, url } where url is a short-lived PUT url. The client
// MUST send the same Content-Type it declared here (the signature binds it).
const presignUpload = async ({ kind, scope, ref, contentType, bytes }) => {
  const rule = UPLOAD_KINDS[kind];
  if (!rule) throw bad("Unknown upload kind");
  if (!rule.types.includes(contentType)) {
    throw bad(`${kind} must be one of: ${rule.types.join(", ")}`);
  }
  if (bytes != null && Number(bytes) > rule.maxBytes) {
    throw bad(`${kind} exceeds the ${Math.round(rule.maxBytes / 1048576)} MB limit`);
  }
  if (!isR2Configured()) throw S3_UNCONFIGURED();

  const key = buildUploadKey(kind, scope, ref, contentType);
  const url = await getSignedUrl(
    getR2Client(),
    new PutObjectCommand({ Bucket: getPrivateBucket(), Key: key, ContentType: contentType }),
    { expiresIn: 300, signableHeaders: new Set(["content-type"]) },
  );
  return { key, url, expiresIn: 300 };
};

// Confirm the object actually landed and matches the kind's rules before any
// document stores its key. Throws { status:404 } if the client skipped the PUT.
// The key must be one presignUpload would issue for this scope and ref, so a caller
// can never attach (and then read) an object uploaded by someone else.
const confirmUpload = async ({ kind, scope, ref, key }) => {
  const rule = UPLOAD_KINDS[kind];
  if (!rule) throw bad("Unknown upload kind");
  if (!String(key || "").startsWith(`${rule.folder}/`)) throw bad("Key does not match kind");
  const issued = rule.types.map((type) => buildUploadKey(kind, scope, ref, type));
  if (!issued.includes(key)) throw bad("Key does not match this upload");
  if (!isR2Configured()) throw S3_UNCONFIGURED();

  let head;
  try {
    head = await getR2Client().send(
      new HeadObjectCommand({ Bucket: getPrivateBucket(), Key: key }),
    );
  } catch (error) {
    if (error?.name === "NotFound" || error?.$metadata?.httpStatusCode === 404) {
      throw Object.assign(new Error("Uploaded object not found"), { status: 404 });
    }
    throw error;
  }
  // The link can't hold the size: a phone's own count of a file is sometimes off, and its upload would fail
  if (head.ContentLength > rule.maxBytes) {
    await getR2Client().send(new DeleteObjectCommand({ Bucket: getPrivateBucket(), Key: key })).catch((e) => console.error("[R2] too large, not deleted:", e.message));
    throw bad("Uploaded file is too large");
  }
  return {
    key,
    bytes: head.ContentLength || 0,
    mimeType: head.ContentType || "application/octet-stream",
  };
};

// Short-lived GET url for playback (e.g. a recording in the web admin panel).
const getSignedReadUrl = async (key, expiresIn = 300) => {
  if (!isR2Configured()) throw S3_UNCONFIGURED();
  const url = await getSignedUrl(
    getR2Client(),
    new GetObjectCommand({ Bucket: getPrivateBucket(), Key: key }),
    { expiresIn },
  );
  return { url, expiresIn };
};

module.exports = {
  uploadLogoAndGetUrl,
  uploadSharedFile,
  savePrivateFile,
  readPrivateFile,
  uploadAppInstaller,
  getAppRelease,
  openAppInstaller,
  checkR2Connection,
  getR2StatusSummary,
  isR2Configured,
  uploadBlogImageAndGetUrl,
  presignUpload,
  confirmUpload,
  getSignedReadUrl,
  UPLOAD_KINDS,
};

