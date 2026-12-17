// Shared constants and dynamic image/category helpers (menu items loaded from MongoDB)
const CONFIG = {
    gstRate: 0.05,
    couponCode: ["HCL10", "GCET10"],
    couponRate: 0.10,
    minimumCouponAmount: 300,
    comboEnabled: true,
    comboPrice: 115,
    upiId: "bumireddychandu@ptyes", // UPI ID encoded in the supplied payment QR
    upiName: "BUMIREDDY  VENKATA CHANDU", // payee name encoded in the supplied payment QR
    menuBaseUrl: "" // optional: address phones can reach, e.g. "http://192.168.1.10:8000" (used by the menu QR code)
};
const COMBO_ITEMS = { main: "F101", drink: "F103" };

const CATEGORY_ICON_MAP = {
    "all": "🍽️",
    "biryani": "🍛",
    "starters": "🥟",
    "chinese": "🥡",
    "main course": "🍲",
    "soups": "🥣",
    "salads": "🥗",
    "tandoori": "🔥",
    "kebabs": "🍢",
    "fast food": "🌮",
    "pizza": "🍕",
    "pasta": "🍝",
    "burgers": "🍔",
    "sandwiches": "🥪",
    "rolls & wraps": "🌯",
    "snacks": "🍟",
    "snacks & sides": "🍟",
    "indian breads": "🫓",
    "desserts": "🍮",
    "ice cream": "🍨",
    "beverages": "🥤",
    "drinks": "🥤",
    "mocktails": "🍹",
    "cocktails": "🍸",
    "tea & coffee": "☕",
    "juices": "🧃",
    "milkshakes": "🥛",
    "lunch specials": "🍱",
    "dinner specials": "🍽️",
    "kids menu": "🧒",
    "combos": "🛍️",
    "meals": "🍛",
};

const getCategoryIcon = (category) => {
    const key = String(category || "").trim().toLowerCase();
    return CATEGORY_ICON_MAP[key] || "🍽️";
};

const buildCategoriesList = (categoryNames = []) => {
    const seen = new Set(["all"]);
    const list = [["All", "🍽️"]];
    categoryNames.forEach((name) => {
        const clean = String(name || "").trim();
        const lower = clean.toLowerCase();
        if (!clean || seen.has(lower)) return;
        seen.add(lower);
        list.push([clean, getCategoryIcon(clean)]);
    });
    return list;
};

const fallbackImg = (category) => "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='240'><rect width='100%' height='100%' fill='#16356b'/><text x='50%' y='55%' font-size='80' text-anchor='middle'>${getCategoryIcon(category)}</text></svg>`
);

const getItemImageSrc = (item) => {
    if (item && typeof item.image === "string" && item.image.trim()) {
        return item.image;
    }
    return fallbackImg(item?.category);
};

function nextImg(el, category) {
    el.onerror = null;
    el.src = fallbackImg(category);
}
