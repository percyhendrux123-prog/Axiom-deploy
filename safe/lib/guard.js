// Made from RULES.json by scripts/build.mjs. Do not edit by hand.
// Runs first on every page. The browser's own policy (the header and the tag above this script) stops
// most ways of sending text out. This closes some it does not cover: moving the page to another address,
// opening a window, cookies, peer-to-peer connections, saved data, and requests back to our own server.
// It is a second lock, written in the same language as the pages, so it is not a wall against hostile code.
(() => {
  const TOOLS = {
  "home": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src 'none'"
  },
  "check": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src 'none'"
  },
  "photo": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [],
    "calls": false,
    "downloads": true,
    "seal": "default-src 'none'; connect-src 'none'"
  },
  "pause": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [
      "localStorage"
    ],
    "calls": true,
    "downloads": false,
    "seal": "default-src 'none'; connect-src 'none'; manifest-src 'self'"
  },
  "memory": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/",
      "https://help.openai.com/en/articles/8590148-memory-in-chatgpt",
      "https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context",
      "https://support.google.com/gemini/answer/18617127?hl=en&co=GENIE.Platform%3DDesktop"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src 'none'"
  },
  "keys": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/",
      "https://platform.openai.com/settings/organization/limits",
      "https://platform.claude.com/spending/spend-limits",
      "https://aistudio.google.com/spend",
      "https://console.x.ai/team/default/billing",
      "https://openrouter.ai/settings/keys"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src 'none'; worker-src 'self'"
  },
  "package": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src https://registry.npmjs.org https://api.npmjs.org https://pypi.org"
  },
  "exposure": {
    "opens": [
      "https://deployaxiom.com/",
      "https://deployaxiom.com/privacy/",
      "https://deployaxiom.com/terms/"
    ],
    "storage": [],
    "calls": false,
    "downloads": false,
    "seal": "default-src 'none'; connect-src https://dns.google https://api.github.com"
  }
};
  const PATHS = ["","check/","photo/","pause/","memory/","keys/","browser/","package/","exposure/"];
  const HASHES = ['', '#main', '#promise', '#now'];
  const tool = TOOLS[document.documentElement.dataset.tool] ?? { opens: [], storage: [], calls: false, downloads: false, seal: "default-src 'none'" };
  const base = new URL('../', document.currentScript.src);
  const pages = PATHS.map((path) => new URL(path, base).href);

  const allowed = (address) => {
    let url;
    try { url = new URL(address, location.href); } catch { return false; }
    if (url.protocol === 'tel:') return tool.calls && /^tel:\+?\d+$/.test(url.href);
    if (tool.opens.includes(url.href)) return true;
    const page = url.href.slice(0, url.href.length - url.hash.length);
    // A jump inside this page, however it was reached, or one of our own pages with nothing added to its address.
    return HASHES.includes(url.hash) && (pages.includes(page) || (url.hash !== '' && page === location.href.split('#')[0]));
  };
  const lock = (target, name, value) => {
    try { Object.defineProperty(target, name, { value, writable: false, configurable: false }); } catch { /* this browser keeps its own */ }
  };

  // Leaving the page, by code or by link, only to an address on the list.
  window.navigation?.addEventListener('navigate', (event) => {
    if (event.navigationType === 'reload' || event.navigationType === 'traverse') return;
    const { url } = event.destination;
    if (event.downloadRequest != null || url.startsWith('blob:')) {
      if (tool.downloads && url.startsWith(`blob:${location.origin}/`)) return;
    } else if (allowed(url)) return;
    event.preventDefault();
  });
  const onClick = (event) => {
    const link = event.composedPath().find((node) => node.nodeName?.toLowerCase() === 'a');
    if (!link || !link.href) return;
    if (tool.downloads && link.hasAttribute('download') && link.href.startsWith(`blob:${location.origin}/`)) return;
    if (!allowed(link.href)) event.preventDefault();
  };
  window.addEventListener('click', onClick, true);
  window.addEventListener('auxclick', onClick, true); // the middle button
  lock(window, 'open', () => null);

  // Nothing is kept unless RULES.json says so.
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches', 'cookieStore']) {
    if (!tool.storage.includes(name)) lock(window, name, undefined);
  }
  try { Object.defineProperty(document, 'cookie', { get: () => '', set: () => {}, configurable: false }); } catch { /* as above */ }
  for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection']) if (name in window) lock(window, name, undefined);

  // Once the page is drawn it needs nothing more, so it may load nothing more, not even from our own server.
  window.addEventListener('load', async () => {
    try { await Promise.allSettled([...document.fonts].map((font) => font.load())); } catch { /* seal anyway */ }
    const seal = document.createElement('meta');
    seal.httpEquiv = 'Content-Security-Policy';
    seal.content = tool.seal;
    document.head.append(seal);
    document.documentElement.dataset.sealed = 'yes';
  });
})();
