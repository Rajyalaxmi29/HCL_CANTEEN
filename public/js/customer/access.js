// QR access gate for the customer page (loaded in <head> so the menu never flashes).
// The menu is hidden until the page is opened from the QR link (?qr=TOKEN).
// Once unlocked, the tab stays unlocked for the browser session.
// NOTE: this is a front-end gate only. Anyone who knows the link can open it; real enforcement needs a backend.
const QR_TOKEN = "HCL-CANTEEN-QR";            // change this value to issue a new QR
const QR_ACCESS_KEY = "smartCanteenQrAccess";
(() => {
    try {
        const params = new URLSearchParams(location.search);
        if (params.get("qr") === QR_TOKEN) {
            sessionStorage.setItem(QR_ACCESS_KEY, "1");
            params.delete("qr");                // keep the address bar clean
            const query = params.toString();
            history.replaceState(null, "", location.pathname + (query ? "?" + query : "") + location.hash);
        }
        if (sessionStorage.getItem(QR_ACCESS_KEY) === "1") document.documentElement.classList.add("unlocked");
    } catch (e) { /* storage blocked: page stays locked */ }
})();
