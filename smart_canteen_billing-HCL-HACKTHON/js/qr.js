// Menu QR code: shown on the customer page as soon as it loads.
// Scanning it opens the menu card (?qr=TOKEN#menu) on the customer's phone and unlocks it.
(() => {
    const $q = (id) => document.getElementById(id);
    const box = $q("menuQr");
    if (!box || typeof qrcode !== "function") return;

    let currentSavedBase = CONFIG.menuBaseUrl || "";

    const parseBase = (text) => {
        try {
            const u = new URL(String(text).trim());
            return /^https?:$/.test(u.protocol) ? u : null;
        } catch {
            return null;
        }
    };
    const isLocalOnly = () =>
        location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

    const buildMenuUrl = () => {
        const base = parseBase(currentSavedBase) || new URL(location.href);
        const targetName = location.pathname.endsWith("/index.html") || location.pathname === "/"
            ? "index.html"
            : location.pathname.replace(/^\//, "");
        const url = new URL(targetName || "index.html", base);
        url.searchParams.set("qr", QR_TOKEN);
        url.hash = "menu";
        return url.href;
    };

    const renderHint = () => {
        const hint = $q("qrHint");
        if (!hint) return;
        const menuUrl = buildMenuUrl();
        const openLink = `<div class="mt-2"><a href="${menuUrl}" class="btn btn-sm btn-accent">Open Customer Menu →</a> <code class="d-inline-block ms-1 small text-break">${menuUrl}</code></div>`;
        if (currentSavedBase && parseBase(currentSavedBase)) {
            hint.innerHTML = `<button type="button" class="btn btn-sm btn-primary" id="qrResetBtn">Use this page's address</button>${openLink}<div id="qrError" class="text-danger mt-1"></div>`;
        } else if (isLocalOnly()) {
            hint.innerHTML = `<div class="text-warning-emphasis mb-2">⚠️ Phones cannot open <b>localhost</b>. Enter this computer's address (same Wi-Fi), e.g. <b>http://192.168.1.10:5000/canteen/</b></div>
                <div class="input-group input-group-sm"><input id="qrBaseInput" class="form-control" type="url" placeholder="http://192.168.1.10:5000/canteen/" aria-label="Public address of this site"><button type="button" class="btn btn-accent" id="qrSaveBtn">Update QR</button></div>
                ${openLink}<div id="qrError" class="text-danger mt-1"></div>`;
        } else {
            hint.innerHTML = openLink;
        }
    };

    const render = () => {
        const url = buildMenuUrl();
        try {
            const qr = qrcode(0, "M");
            qr.addData(url);
            qr.make();
            box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        } catch {
            box.textContent = "Could not create QR code";
        }
        renderHint();
    };

    $q("qrHint").addEventListener("click", async (e) => {
        if (e.target.id === "qrSaveBtn") {
            const base = parseBase($q("qrBaseInput").value);
            if (!base) {
                $q("qrError").textContent = "Enter a full address starting with http:// or https://";
                return;
            }
            const resolvedUrl = base.origin + base.pathname.replace(/[^/]*$/, "");
            try {
                await apiUpdateMenuBaseUrl(resolvedUrl);
                currentSavedBase = resolvedUrl;
                render();
            } catch (err) {
                $q("qrError").textContent = err instanceof Error ? err.message : "Could not save QR address.";
            }
        }
        if (e.target.id === "qrResetBtn") {
            try {
                await apiUpdateMenuBaseUrl("");
                currentSavedBase = "";
                render();
            } catch (err) {
                const errBox = $q("qrError");
                if (errBox) errBox.textContent = err instanceof Error ? err.message : "Could not reset QR address.";
            }
        }
    });

    render();

    if (typeof apiFetchPublicMenu === "function") {
        apiFetchPublicMenu()
            .then((data) => {
                if (data && typeof data.menuBaseUrl === "string" && data.menuBaseUrl !== currentSavedBase) {
                    currentSavedBase = data.menuBaseUrl;
                    render();
                }
            })
            .catch(() => {
                // Keep default QR rendering if server is temporarily unavailable.
            });
    }
})();
