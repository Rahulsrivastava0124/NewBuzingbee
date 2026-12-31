// Meta's own windows (Facebook's JavaScript SDK). For joining a WhatsApp number, Embedded Signup v4:
// it gives a one-time code and the ids of what was joined; the server does the rest.
const SDK = "https://connect.facebook.net/en_US/sdk.js";
const BLOCKED = "Meta's window could not load. Turn off your ad blocker for this page and reload it.";
let loading = null;

// Load it before the button is pressed: a browser blocks a window that opens later than the click
export const loadMeta = ({ appId, version }) => {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (!window.FB) return reject(new Error(BLOCKED));
      window.FB.init({ appId, version, xfbml: false, autoLogAppEvents: false });
      return resolve();
    };
    script.onerror = () => reject(new Error(BLOCKED));
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null; // can be tried again
    throw error;
  });
  return loading;
};

const fromMeta = (origin) => {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === "https:" && (hostname === "facebook.com" || hostname.endsWith(".facebook.com"));
  } catch {
    return false;
  }
};

// Opens it: { code, wabaId, phoneNumberId }, or null when they closed it
export const openMeta = ({ configId }) =>
  new Promise((resolve, reject) => {
    let code = null;
    let ids = null;
    let said = "";
    let timer = null;
    const end = (settle, value) => {
      window.removeEventListener("message", listen);
      clearTimeout(timer);
      settle(value);
    };
    const check = () => code && ids && end(resolve, { code, ...ids });
    // the ids come as a message from its window, before or after the code
    function listen(event) {
      if (!fromMeta(event.origin)) return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return; // the SDK's own talk
      }
      if (data?.type !== "WA_EMBEDDED_SIGNUP") return;
      if (String(data.event).startsWith("FINISH")) {
        ids = { wabaId: data.data?.waba_id, phoneNumberId: data.data?.phone_number_id };
        check();
      } else if (data.data?.error_message) said = data.data.error_message;
    }
    window.addEventListener("message", listen);
    window.FB.login(
      (response) => {
        code = response.authResponse?.code;
        if (!code) return said ? end(reject, new Error(said)) : end(resolve, null);
        timer = setTimeout(() => end(reject, new Error("Meta did not say which number was added. Please try again.")), 8000);
        return check();
      },
      {
        config_id: configId,
        response_type: "code",
        override_default_response_type: true,
        // a number on the WhatsApp Business app can join too, and stays on the phone
        extras: { setup: {}, featureType: "whatsapp_business_app_onboarding", sessionInfoVersion: "3" },
      },
    );
  });

// The one for choosing Facebook Pages: its one-time code, or null when they closed it
export const openPages = ({ configId }) =>
  new Promise((resolve) => {
    window.FB.login((response) => resolve(response.authResponse?.code || null), {
      config_id: configId,
      response_type: "code",
      override_default_response_type: true,
    });
  });
