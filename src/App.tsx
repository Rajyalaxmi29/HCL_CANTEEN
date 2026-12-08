import { Component as BeamsBackground } from "@/components/ui/beams-background";
import AppleCardCarousel from "@/components/ui/carousel-08";
import template1Background from "../template1_bg.png";
import template2Background from "../template2_bg.png";
import template3Background from "../template3_bg.png";
import template4Background from "../template4_bg.png";
import template5Background from "../template5_bg.png";
import template6Background from "../template6_bg.png";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, Search, X } from "lucide-react";
import { RestaurantMediaUpload, type MediaFiles } from "@/components/ui/restaurant-media-upload";
import { RestaurantReview } from "@/components/ui/restaurant-review";
import { RestaurantSuccess } from "@/components/ui/restaurant-success";
import { Dashboard } from "@/components/ui/dashboard";
import { type ManagedMenu, type ManagedTemplate, type MenuSection, type TemplateId } from "@/components/ui/menu-management";
import GlassCard from "@/components/ui/glass-card";
import MenuItemConfigurator, { type MenuItem } from "@/components/ui/menu-item-configurator";
import MenuPreview from "@/components/ui/menu-preview";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";
import UniqueLoading from "@/components/ui/morph-loading";

interface RestaurantConfig {
  restaurantName: string;
  tagline: string;
  description: string;
  highlight: string;
  nameFontStyle?: "elegant" | "classic" | "modern" | "bold" | "minimal";
}

const defaultCategorySections: MenuSection[] = [
  {
    title: "FOOD",
    categories: [
      "Biryani",
      "Starters",
      "Chinese",
      "Main Course",
      "Soups",
      "Salads",
      "Tandoori",
      "Kebabs",
      "Fast Food",
      "Pizza",
      "Pasta",
      "Burgers",
      "Sandwiches",
      "Rolls & Wraps",
      "Snacks",
    ],
    supportsDiet: true,
    helperText: "Veg and Non-Veg options",
  },
  {
    title: "DESSERTS & SWEETS",
    categories: ["Desserts", "Ice Cream"],
    supportsDiet: false,
    helperText: "Select to add dessert items",
  },
  {
    title: "BEVERAGES",
    categories: ["Beverages", "Mocktails", "Cocktails", "Tea & Coffee", "Juices", "Milkshakes"],
    supportsDiet: false,
    helperText: "Select to add drinks",
  },
  {
    title: "OTHER MENUS",
    categories: ["Lunch Specials", "Dinner Specials", "Kids Menu", "Combos"],
    supportsDiet: false,
    helperText: "Select to add menu items",
  },
];

/* Global styles */
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400;6..96,500;6..96,600;6..96,700&family=Space+Grotesk:wght@200;300;400;600;700;800&display=swap');

  * {
    box-sizing: border-box;
  }

  body {
    margin: 0;
    padding: 0;
    background: #0a0a0a;
    font-family: 'Space Grotesk', sans-serif;
    overflow: hidden;
  }

  /* shadcn design tokens for the dark theme */
  :root {
    --background: 10 10 10;
    --foreground: 250 250 250;
    --card: 23 23 23;
    --card-foreground: 250 250 250;
    --popover: 23 23 23;
    --popover-foreground: 250 250 250;
    --primary: 250 250 250;
    --primary-foreground: 10 10 10;
    --secondary: 39 39 42;
    --secondary-foreground: 250 250 250;
    --muted: 39 39 42;
    --muted-foreground: 161 161 170;
    --accent: 39 39 42;
    --accent-foreground: 250 250 250;
    --destructive: 239 68 68;
    --destructive-foreground: 250 250 250;
    --border: 63 63 70;
    --input: 63 63 70;
    --ring: 161 161 170;
  }

  /* Map CSS vars to Tailwind-compatible format */
  .text-foreground { color: rgb(250 250 250); }
  .bg-background { background-color: rgb(10 10 10); }
  .border-border { border-color: rgb(63 63 70); }

  /* Ensure scrollbar is hidden within the carousel container */
  .overflow-hidden { overflow: hidden; }
`;

type TemplateScreen = "template1" | "template2" | "template3" | "template4" | "template5" | "template6";

const templateBackgrounds: Record<TemplateScreen, string> = {
  template1: template1Background,
  template2: template2Background,
  template3: template3Background,
  template4: template4Background,
  template5: template5Background,
  template6: template6Background,
};

function isTemplateScreen(value: string | null): value is TemplateScreen {
  return value !== null && Object.prototype.hasOwnProperty.call(templateBackgrounds, value);
}

function loadSavedMenuBuilderState() {
  const empty = {
    selectedCategories: {} as Record<string, boolean>,
    selectedDietByCategory: {} as Record<string, { veg: boolean; nonVeg: boolean }>,
    menuItemsByCategory: {} as Record<string, MenuItem[]>,
  };
  try {
    const saved = localStorage.getItem("menuBuilderState");
    if (!saved) return empty;
    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed !== "object" || parsed === null) return empty;
    const value = parsed as Partial<typeof empty>;
    return {
      selectedCategories: value.selectedCategories ?? empty.selectedCategories,
      selectedDietByCategory: value.selectedDietByCategory ?? empty.selectedDietByCategory,
      menuItemsByCategory: value.menuItemsByCategory ?? empty.menuItemsByCategory,
    };
  } catch (error) {
    console.error("Could not restore the saved menu builder data.", error);
    return empty;
  }
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  try {
    const arr = dataUrl.split(",");
    const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  } catch {
    return null;
  }
}

function loadSavedMediaFiles(): MediaFiles {
  const empty: MediaFiles = { logo: [], photos: [], videos: [], ads: [] };
  try {
    const savedLogo = localStorage.getItem("restaurantLogoUrl");
    if (savedLogo) {
      const logo = dataUrlToFile(savedLogo, "restaurant-logo.png");
      if (logo) empty.logo = [logo];
    }
    const savedMedia = localStorage.getItem("roboworkz.restaurant-media.v1");
    if (!savedMedia) return empty;
    const parsed: unknown = JSON.parse(savedMedia);
    if (typeof parsed !== "object" || parsed === null) return empty;
    for (const key of ["photos", "videos", "ads"] as const) {
      const entries = (parsed as Partial<Record<typeof key, Array<{ name: string; dataUrl: string }>>>)[key];
      if (!Array.isArray(entries)) continue;
      empty[key] = entries.flatMap((entry) => {
        const file = dataUrlToFile(entry.dataUrl, entry.name);
        return file ? [file] : [];
      });
    }
  } catch (error) {
    console.error("Could not restore restaurant media.", error);
  }
  return empty;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error(`Could not read ${file.name}.`));
    reader.onerror = () => reject(reader.error ?? new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function App() {
  const [screen, setScreen] = useState<"details" | "media" | "review" | "success" | "templates" | "template1" | "template2" | "template3" | "template4" | "template5" | "template6">("details");
  const [templateAccessRequest, setTemplateAccessRequest] = useState<"back-to-templates" | "dashboard-control" | null>(null);
  const [controlAccessToken, setControlAccessToken] = useState(0);
  const [templateAccessUser, setTemplateAccessUser] = useState("");
  const [templateAccessPassword, setTemplateAccessPassword] = useState("");
  const [templateAccessMessage, setTemplateAccessMessage] = useState("");
  const [isDashboard, setIsDashboard] = useState(
    () => window.location.pathname.replace(/\/+$/, "") === "/dashboard",
  );
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateScreen>(() => {
    const savedTemplate = localStorage.getItem("selectedRestaurantTemplate");
    return isTemplateScreen(savedTemplate) ? savedTemplate : "template1";
  });
  const [isTemplateLoading, setIsTemplateLoading] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<MediaFiles>(loadSavedMediaFiles);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [restaurantConfig, setRestaurantConfig] = useState<RestaurantConfig>(() => {
    try {
      const saved = localStorage.getItem("restaurantConfig");
      return saved
        ? ({ ...{ restaurantName: "", tagline: "", description: "", highlight: "" }, ...JSON.parse(saved) } as RestaurantConfig)
        : { restaurantName: "", tagline: "", description: "", highlight: "" };
    } catch {
      return { restaurantName: "", tagline: "", description: "", highlight: "" };
    }
  });
  const isDarkTemplate = screen === "template3";
  const nameFontFamily = "'Bodoni Moda', Georgia, 'Times New Roman', serif";
  const nameFontWeight = restaurantConfig.nameFontStyle === "minimal" ? 500 : 700;
  const nameFontStyle = restaurantConfig.nameFontStyle === "classic" ? "italic" : "normal";
  const templateVars: CSSProperties = {
    "--template-text": isDarkTemplate ? "#ffffff" : "#18212b",
    "--template-heading": isDarkTemplate ? "#ffffff" : "#111820",
    "--template-muted": isDarkTemplate ? "rgba(255, 255, 255, 0.72)" : "rgba(24, 33, 43, 0.62)",
    "--template-border": isDarkTemplate ? "rgba(255, 255, 255, 0.95)" : "rgba(24, 33, 43, 0.24)",
    "--template-panel": isDarkTemplate ? "rgba(4, 17, 24, 0.58)" : "rgba(255, 255, 255, 0.24)",
    "--template-surface": isDarkTemplate ? "rgba(4, 17, 24, 0.68)" : "rgba(255, 255, 255, 0.68)",
    "--template-card-text": "#000000",
    "--template-card-muted": "rgba(24, 33, 43, 0.62)",
    "--template-card-background": isDarkTemplate ? "#ffffff" : "rgba(255, 255, 255, 0.55)",
  } as CSSProperties;
  const [initialMenuBuilderState] = useState(loadSavedMenuBuilderState);
  const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>(initialMenuBuilderState.selectedCategories);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [selectedDietByCategory, setSelectedDietByCategory] = useState<
    Record<string, { veg: boolean; nonVeg: boolean }>
  >(initialMenuBuilderState.selectedDietByCategory);
  const [menuItemsByCategory, setMenuItemsByCategory] = useState<Record<string, MenuItem[]>>(initialMenuBuilderState.menuItemsByCategory);
  const [menuSections, setMenuSections] = useState<MenuSection[]>(defaultCategorySections);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isCategorySearchOpen, setIsCategorySearchOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const categorySectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const [configurationTarget, setConfigurationTarget] = useState<{
    categoryName: string;
    foodType: string;
  } | null>(null);
  const [workflowStage, setWorkflowStage] = useState<"builder" | "preview" | "sent">("builder");
  const [saveMessage, setSaveMessage] = useState("");
  const categorySections = menuSections;

  useEffect(() => {
    localStorage.setItem("restaurantConfig", JSON.stringify(restaurantConfig));
  }, [restaurantConfig]);

  useEffect(() => {
    const syncDashboardRoute = () => {
      setIsDashboard(window.location.pathname.replace(/\/+$/, "") === "/dashboard");
    };
    window.addEventListener("popstate", syncDashboardRoute);
    return () => window.removeEventListener("popstate", syncDashboardRoute);
  }, []);

  const openDashboard = () => {
    if (window.location.pathname.replace(/\/+$/, "") !== "/dashboard") {
      window.history.pushState({}, "", "/dashboard");
    }
    setIsDashboard(true);
  };

  const navigateFromDashboard = (destination: string) => {
    window.history.pushState({}, "", "/");
    setIsDashboard(false);

    if (destination === "template") {
      setScreen("templates");
    }
  };

  const requestTemplateAccess = (request: "back-to-templates" | "dashboard-control") => {
    setTemplateAccessUser("");
    setTemplateAccessPassword("");
    setTemplateAccessMessage("");
    setTemplateAccessRequest(request);
  };

  const authorizeTemplateAccess = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (templateAccessUser.trim().toLowerCase() !== "operator@example.com" || templateAccessPassword !== "demo") {
      setTemplateAccessMessage("Invalid demo login. Check the email ID and password and try again.");
      return;
    }
    const request = templateAccessRequest;
    setTemplateAccessRequest(null);
    setTemplateAccessMessage("");
    if (request === "back-to-templates") {
      setScreen("templates");
      setWorkflowStage("builder");
    } else if (request === "dashboard-control") {
      setControlAccessToken((token) => token + 1);
    }
  };

  const handleTemplateSelect = (template: TemplateScreen) => {
    if (isTemplateLoading) return;
    setIsTemplateLoading(true);
    window.setTimeout(() => {
      localStorage.setItem("selectedRestaurantTemplate", template);
      setSelectedTemplate(template);
      setScreen(template);
      setWorkflowStage("builder");
      setIsTemplateLoading(false);
    }, 1200);
  };

  const handleSetupMediaChange = (media: MediaFiles) => {
    setMediaFiles(media);
    void Promise.all([
      Promise.all(media.photos.map(async (file) => ({ name: file.name, type: file.type, dataUrl: await fileToDataUrl(file) }))),
      Promise.all(media.videos.map(async (file) => ({ name: file.name, type: file.type, dataUrl: await fileToDataUrl(file) }))),
      Promise.all(media.ads.map(async (file) => ({ name: file.name, type: file.type, dataUrl: await fileToDataUrl(file) }))),
    ]).then(([photos, videos, ads]) => {
      localStorage.setItem("roboworkz.restaurant-media.v1", JSON.stringify({ photos, videos, ads }));
    }).catch((error: unknown) => {
      console.error("Could not save restaurant media in browser storage.", error);
    });
  };

  const persistMenu = (): boolean => {
    const payload = {
      restaurantConfig,
      selectedCategories,
      selectedDietByCategory,
      menuItemsByCategory,
    };
    try {
      localStorage.setItem("menuBuilderState", JSON.stringify(payload));
    } catch (error) {
      console.error("Could not save the initialization menu.", error);
      setSaveMessage("Could not save the menu. Browser storage may be full.");
      return false;
    }
    setSaveMessage("Menu saved");
    return true;
  };

  const handleMenuConfirm = () => {
    if (!Object.values(menuItemsByCategory).some((items) => items.length > 0)) {
      setSaveMessage("Add at least one menu item before confirming");
      return;
    }
    if (!persistMenu()) return;
    setWorkflowStage("preview");
  };

  const allCategories = categorySections.flatMap((section) => section.categories);
  const searchTerm = categorySearch.trim().toLowerCase();
  const searchResults = searchTerm
    ? [
        ...allCategories
          .filter((category) => category.toLowerCase().includes(searchTerm))
          .map((category) => ({ type: "category" as const, name: category, category })),
        ...Object.values(menuItemsByCategory)
          .flat()
          .filter((item) => item.name.toLowerCase().includes(searchTerm))
          .map((item) => ({ type: "item" as const, name: item.name, category: item.category })),
      ]
    : [];

  const scrollToCategory = (category: string) => {
    setActiveCategory(category);
    categorySectionRefs.current[category]?.scrollIntoView({ behavior: "smooth", block: "start" });
    setIsCategorySearchOpen(false);
  };

  const defaultMenu: ManagedMenu = {
    id: "main-menu",
    name: restaurantConfig.restaurantName ? `${restaurantConfig.restaurantName} Menu` : "Main Menu",
    templateId: selectedTemplate,
    sections: categorySections,
    selectedCategories,
    selectedDietByCategory,
    itemsByCategory: menuItemsByCategory,
  };
  const availableTemplates: ManagedTemplate[] = (["template1", "template2", "template3", "template4", "template5", "template6"] as TemplateId[]).map((id, index) => ({
    id,
    name: ["Classic", "Modern", "Midnight", "Fresh", "Elegant", "Minimal"][index],
    baseTemplate: id,
  }));

  return (
    <>
      <style>{globalStyles}</style>

      {/*
        HMI Canvas — up to 1024 × 600 px, fitted to the browser viewport.
      */}
      <div
        style={{
          width: "100vw",
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "min(1024px, 100vw)",
            height: "min(600px, 100vh)",
            position: "relative",
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          {isDashboard ? (
            <Dashboard
              config={restaurantConfig}
              logoFile={mediaFiles.logo[0] ?? null}
              logoUrl={localStorage.getItem("restaurantLogoUrl")}
              onConfigChange={(updates) => setRestaurantConfig((current) => ({ ...current, ...updates }))}
              defaultMenu={defaultMenu}
              menuTemplates={availableTemplates}
              onActiveMenuChange={(menu, baseTemplate) => {
                setSelectedTemplate(baseTemplate);
                setMenuSections(menu.sections);
                setSelectedCategories(menu.selectedCategories);
                setSelectedDietByCategory(menu.selectedDietByCategory);
                setMenuItemsByCategory(menu.itemsByCategory);
                setWorkflowStage("builder");
              }}
              backgroundImage={templateBackgrounds[selectedTemplate]}
              selectedTemplate={selectedTemplate}
              controlAccessToken={controlAccessToken}
              onNavigate={(destination) => {
                if (destination === "control") {
                  requestTemplateAccess("dashboard-control");
                  return;
                }
                navigateFromDashboard(destination);
              }}
              onLogout={() => {
                window.history.pushState({}, "", "/");
                setIsDashboard(false);
                setScreen("details");
              }}
            />
          ) : screen === "details" ? (
            <BeamsBackground>
              <div
                style={{
                  width: "1024px",
                  height: "600px",
                  display: "grid",
                  placeItems: "center",
                  padding: "24px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    maxWidth: "560px",
                    padding: "28px 30px 22px",
                    border: "1px solid rgba(255, 255, 255, 0.55)",
                    borderRadius: "28px",
                    background: "rgba(255, 255, 255, 0.14)",
                    backdropFilter: "blur(18px) saturate(135%)",
                    WebkitBackdropFilter: "blur(18px) saturate(135%)",
                    boxShadow: "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
                    color: "#ffffff",
                  }}
                >
                  <div style={{ marginBottom: "20px" }}>
                    <h1 style={{ margin: 0, fontSize: "34px", lineHeight: 1, fontWeight: 700, letterSpacing: "-0.04em", color: "#ffffff" }}>
                      Restaurant details
                    </h1>
                  </div>

                  <div style={{ display: "grid", gap: "16px" }}>
                    <label style={{ display: "grid", gap: "7px", fontSize: "12px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.04em" }}>
                      <span>Restaurant Name <span style={{ color: "#ef4444" }}>*</span></span>
                      <input
                        value={restaurantConfig.restaurantName}
                        onChange={(event) => setRestaurantConfig((current) => ({ ...current, restaurantName: event.target.value }))}
                        required
                        placeholder="Spice Garden"
                        style={{
                          width: "100%",
                          minHeight: "42px",
                          padding: "0 14px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "12px",
                          background: "rgba(255, 255, 255, 0.72)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "7px", fontSize: "12px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.04em" }}>
                      <span>Tagline <span style={{ color: "#ef4444" }}>*</span></span>
                      <input
                        value={restaurantConfig.tagline}
                        onChange={(event) => setRestaurantConfig((current) => ({ ...current, tagline: event.target.value }))}
                        required
                        placeholder="Freshly cooked every day"
                        style={{
                          width: "100%",
                          minHeight: "42px",
                          padding: "0 14px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "12px",
                          background: "rgba(255, 255, 255, 0.72)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "7px", fontSize: "12px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.04em" }}>
                      About the Restaurant
                      <textarea
                        value={restaurantConfig.description}
                        onChange={(event) => setRestaurantConfig((current) => ({ ...current, description: event.target.value }))}
                        placeholder="A cozy place serving handcrafted favorites and memorable dining experiences."
                        rows={3}
                        style={{
                          width: "100%",
                          padding: "12px 14px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "12px",
                          background: "rgba(255, 255, 255, 0.72)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "14px",
                          resize: "none",
                          outline: "none",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "7px", fontSize: "12px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.04em" }}>
                      Restaurant Highlight
                      <input
                        value={restaurantConfig.highlight}
                        onChange={(event) => setRestaurantConfig((current) => ({ ...current, highlight: event.target.value }))}
                        placeholder="Authentic Indian Cuisine"
                        style={{
                          width: "100%",
                          minHeight: "42px",
                          padding: "0 14px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "12px",
                          background: "rgba(255, 255, 255, 0.72)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                    </label>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "24px" }}>
                    <button
                      type="button"
                      disabled={!restaurantConfig.restaurantName.trim() || !restaurantConfig.tagline.trim()}
                      onClick={() => {
                        if (!restaurantConfig.restaurantName.trim() || !restaurantConfig.tagline.trim() || isTemplateLoading) {
                          return;
                        }
                        setIsTemplateLoading(true);
                        window.setTimeout(() => {
                          setScreen("media");
                          setIsTemplateLoading(false);
                        }, 1200);
                      }}
                      style={{
                        minHeight: "42px",
                        padding: "0 18px",
                        border: 0,
                        borderRadius: "12px",
                        background: "#ffffff",
                        color: "#111827",
                        font: "inherit",
                        fontSize: "13px",
                        fontWeight: 800,
                        letterSpacing: "0.06em",
                        cursor: Boolean(restaurantConfig.restaurantName.trim() && restaurantConfig.tagline.trim()) ? "pointer" : "not-allowed",
                        opacity: Boolean(restaurantConfig.restaurantName.trim() && restaurantConfig.tagline.trim()) ? 1 : 0.4,
                        transition: "opacity 0.2s ease, transform 0.1s ease",
                      }}
                    >
                      CONTINUE
                    </button>
                  </div>
                </div>
              </div>
            </BeamsBackground>
          ) : screen === "media" ? (
            <BeamsBackground>
              <div
                style={{
                  width: "1024px",
                  height: "600px",
                  display: "grid",
                  placeItems: "center",
                  padding: "24px",
                  overflow: "hidden",
                }}
              >
                <RestaurantMediaUpload
                  mediaFiles={mediaFiles}
                  onMediaChange={handleSetupMediaChange}
                  isLoading={isTemplateLoading}
                  onContinue={() => {
                    if (isTemplateLoading) return;
                    setIsTemplateLoading(true);
                    window.setTimeout(() => {
                      setScreen("review");
                      setIsTemplateLoading(false);
                    }, 1200);
                  }}
                  onSkip={() => {
                    if (isTemplateLoading) return;
                    setIsTemplateLoading(true);
                    window.setTimeout(() => {
                      setScreen("review");
                      setIsTemplateLoading(false);
                    }, 1200);
                  }}
                />
              </div>
            </BeamsBackground>
          ) : screen === "review" ? (
            <BeamsBackground>
              <div
                style={{
                  width: "1024px",
                  height: "600px",
                  display: "grid",
                  placeItems: "center",
                  padding: "24px",
                  overflow: "hidden",
                }}
              >
                <RestaurantReview
                  restaurantName={restaurantConfig.restaurantName}
                  tagline={restaurantConfig.tagline}
                  description={restaurantConfig.description}
                  highlight={restaurantConfig.highlight}
                  mediaFiles={mediaFiles}
                  onEditDetails={() => setScreen("details")}
                  onConfirmSubmit={() => {
                    if (isSubmitting) return;
                    setIsSubmitting(true);
                    window.setTimeout(() => {
                      setIsSubmitting(false);
                      setScreen("success");
                    }, 1500);
                  }}
                  isSubmitting={isSubmitting}
                />
              </div>
            </BeamsBackground>
          ) : screen === "success" ? (
            <BeamsBackground>
              <div
                style={{
                  width: "1024px",
                  height: "600px",
                  display: "grid",
                  placeItems: "center",
                  padding: "24px",
                  overflow: "hidden",
                }}
              >
                <RestaurantSuccess
                  onContinue={() => {
                    setIsTemplateLoading(true);
                    window.setTimeout(() => {
                      setScreen("templates");
                      setIsTemplateLoading(false);
                    }, 1200);
                  }}
                />
              </div>
            </BeamsBackground>
          ) : (screen === "template1" || screen === "template2" || screen === "template3" || screen === "template4" || screen === "template5" || screen === "template6") ? (
            <div
              style={{
                width: "1024px",
                height: "600px",
                position: "relative",
                backgroundImage: `url(${screen === "template1" ? template1Background : screen === "template2" ? template2Background : screen === "template3" ? template3Background : screen === "template4" ? template4Background : screen === "template5" ? template5Background : template6Background})`,
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                ...templateVars,
              }}
            >
              {!configurationTarget && (workflowStage === "builder" || workflowStage === "sent") && (
                <button
                  type="button"
                  aria-label="Back to templates"
                  onClick={() => {
                    requestTemplateAccess("back-to-templates");
                  }}
                  style={{
                    position: "absolute",
                    top: "20px",
                    left: "20px",
                    zIndex: 30,
                    width: "40px",
                    height: "40px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "none",
                    borderRadius: "9999px",
                    background: "rgba(255, 255, 255, 0.9)",
                    color: "#111827",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                  }}
                >
                  <ArrowLeft size={20} />
                </button>
              )}

              {(screen === "template1" || screen === "template2" || screen === "template3" || screen === "template4" || screen === "template5" || screen === "template6") && !configurationTarget && workflowStage === "builder" && (
                <>
                  {(restaurantConfig.restaurantName || restaurantConfig.tagline) && (
                    <div
                      style={{
                        position: "absolute",
                        top: "12px",
                        left: 0,
                        right: 0,
                        zIndex: 12,
                        pointerEvents: "none",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        gap: "2px",
                        padding: "5px 16px 7px",
                        width: "fit-content",
                        maxWidth: "calc(100% - 64px)",
                        margin: "0 auto",
                        borderRadius: "11px",
                        background: "rgba(255, 255, 255, 0.18)",
                        border: "1px solid rgba(255, 255, 255, 0.28)",
                        backdropFilter: "blur(12px) saturate(120%)",
                        WebkitBackdropFilter: "blur(12px) saturate(120%)",
                        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
                      }}
                    >
                      {restaurantConfig.restaurantName && (
                        <div
                          style={{
                            color: "var(--template-text)",
                            fontFamily: nameFontFamily,
                            fontSize: "36px",
                            fontWeight: nameFontWeight,
                            fontStyle: nameFontStyle,
                            lineHeight: 1,
                            letterSpacing: "0.06em",
                            textShadow: "0 4px 18px rgba(0,0,0,0.2)",
                          }}
                        >
                          {restaurantConfig.restaurantName}
                        </div>
                      )}
                      {restaurantConfig.tagline && (
                        <div
                          style={{
                            color: "var(--template-muted)",
                            fontFamily: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
                            fontSize: "13px",
                            fontWeight: 400,
                            lineHeight: 1.2,
                            letterSpacing: "0.12em",
                            textShadow: "0 3px 12px rgba(0,0,0,0.14)",
                          }}
                        >
                          {restaurantConfig.tagline}
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    style={{
                      position: "absolute",
                      top: "92px",
                      right: "42px",
                      bottom: "28px",
                      left: "42px",
                      padding: "30px 34px",
                      display: "flex",
                      flexDirection: "column",
                      border: "1px solid rgba(255, 255, 255, 0.55)",
                      borderRadius: "28px",
                      background: "var(--template-panel)",
                      backdropFilter: "blur(18px) saturate(135%)",
                      WebkitBackdropFilter: "blur(18px) saturate(135%)",
                      boxShadow: "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
                      color: "var(--template-card-text)",
                    }}
                  >
                    <div style={{ marginBottom: "10px", flexShrink: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "12px",
                          fontWeight: 700,
                          letterSpacing: "0.18em",
                          textTransform: "uppercase",
                          color: "var(--template-muted)",
                        }}
                      >
                        Menu builder
                      </p>
                      <h1
                        style={{
                          margin: "5px 0 0",
                          fontSize: "34px",
                          lineHeight: 1,
                          fontWeight: 700,
                          letterSpacing: "-0.04em",
                          color: "var(--template-text)",
                        }}
                      >
                        Choose category
                      </h1>

                      {/* ── Category Quick Navigation Bar ── */}
                      <div
                        style={{
                          display: "flex",
                          gap: "5px",
                          overflowX: "auto",
                          scrollbarWidth: "none",
                          WebkitOverflowScrolling: "touch",
                          scrollBehavior: "smooth",
                          paddingBottom: "2px",
                          marginTop: "10px",
                        } as React.CSSProperties}
                      >
                        {categorySections.map((section) => {
                          const isActive = activeCategory === section.title;
                          return (
                            <button
                              key={section.title}
                              type="button"
                              onClick={() => scrollToCategory(section.title)}
                              style={{
                                flexShrink: 0,
                                padding: "5px 12px",
                                border: isActive ? "1.5px solid var(--template-text)" : "1px solid var(--template-border)",
                                borderRadius: "20px",
                                background: isActive ? "var(--template-text)" : "rgba(255,255,255,0.08)",
                                color: isActive ? (isDarkTemplate ? "#18212b" : "#ffffff") : "var(--template-text)",
                                font: "inherit",
                                fontSize: "10px",
                                fontWeight: 800,
                                letterSpacing: "0.1em",
                                textTransform: "uppercase",
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                                minHeight: "30px",
                                transition: "all 0.18s ease",
                              }}
                            >
                              {section.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        overflowY: "auto",
                        paddingRight: "8px",
                        scrollbarWidth: "none",
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: "22px", paddingBottom: "8px" }}>
                        {categorySections.map((section) => (
                          <section key={section.title} ref={(el) => { categorySectionRefs.current[section.title] = el; }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "baseline",
                                justifyContent: "space-between",
                                gap: "12px",
                                marginBottom: "9px",
                                paddingBottom: "6px",
                                borderBottom: "1px solid var(--template-border)",
                              }}
                            >
                              <h2
                                style={{
                                  margin: 0,
                                  color: "var(--template-text)",
                                  fontSize: "13px",
                                  fontWeight: 800,
                                  letterSpacing: "0.14em",
                                }}
                              >
                                {section.title}
                              </h2>
                              <span style={{ fontSize: "10px", color: "var(--template-muted)" }}>
                                {section.helperText}
                              </span>
                            </div>

                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                gap: "12px",
                              }}
                            >
                              {section.categories.map((category) => {
                                const isCategorySelected = Boolean(selectedCategories[category]);
                                const configuredItems = section.supportsDiet
                                  ? [
                                      ...(menuItemsByCategory[`${category}-Veg`] ?? []),
                                      ...(menuItemsByCategory[`${category}-Non-Veg`] ?? []),
                                    ]
                                  : menuItemsByCategory[`${category}-General`] ?? [];
                                const dietSelection = selectedDietByCategory[category] ?? {
                                  veg: false,
                                  nonVeg: false,
                                };

                                return (
                                  <GlassCard
                                    compact
                                    key={category}
                                    className="h-[104px] w-full"
                                    onMouseEnter={() => setHoveredCategory(category)}
                                    onMouseLeave={() => setHoveredCategory(null)}
                                    onClick={() => {
                                      if (!section.supportsDiet) {
                                        setConfigurationTarget({ categoryName: category, foodType: "General" });
                                      }
                                    }}
                                    style={{
                                      minHeight: "104px",
                                      padding: isDarkTemplate ? 0 : "17px 22px 17px 28px",
                                      display: "flex",
                                      flexDirection: "column",
                                      justifyContent: "space-between",
                                      border: isDarkTemplate
                                        ? "1px solid rgba(255, 255, 255, 0.35)"
                                        : isCategorySelected || hoveredCategory === category
                                          ? "2px solid var(--template-border)"
                                          : "1px solid var(--template-border)",
                                      borderRadius: "16px",
                                      background: isDarkTemplate
                                        ? "transparent"
                                        : isCategorySelected
                                          ? "rgba(255, 255, 255, 0.78)"
                                          : "rgba(255, 255, 255, 0.56)",
                                      backdropFilter: "blur(10px)",
                                      WebkitBackdropFilter: "blur(10px)",
                                      boxShadow: "0 8px 24px rgba(40, 50, 35, 0.1)",
                                      ...({
                                        "--template-card-content-padding": isDarkTemplate ? "20px 24px" : "0px",
                                      } as CSSProperties),
                                    }}
                                  >
                                    <span
                                      style={{
                                        color: "var(--template-card-text)",
                                        fontSize: "18px",
                                        fontWeight: 900,
                                      }}
                                    >
                                      {category}
                                    </span>

                                    {section.supportsDiet ? (
                                      <div style={{ display: "flex", gap: "5px" }}>
                                        {[
                                          { label: "Veg", key: "veg" as const },
                                          { label: "Non-Veg", key: "nonVeg" as const },
                                        ].map((diet) => (
                                          <button
                                            key={diet.key}
                                            type="button"
                                            aria-pressed={dietSelection[diet.key]}
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              setSelectedDietByCategory((current) => ({
                                                ...current,
                                                [category]: {
                                                  ...(current[category] ?? { veg: false, nonVeg: false }),
                                                  [diet.key]: !dietSelection[diet.key],
                                                },
                                              }));
                                              setConfigurationTarget({ categoryName: category, foodType: diet.label });
                                            }}
                                            style={{
                                              padding: "2px 4px",
                                              border: "none",
                                              borderRadius: 0,
                                              background: "transparent",
                                              color: "var(--template-card-text)",
                                              font: "inherit",
                                              fontSize: "10px",
                                              fontWeight: 700,
                                              cursor: "pointer",
                                            }}
                                          >
                                            <FoodTypeIndicator foodType={diet.label} selected={dietSelection[diet.key]} />
                                          </button>
                                        ))}
                                      </div>
                                    ) : (
                                      <span style={{ fontSize: "11px", color: "var(--template-card-muted)" }}>
                                        {section.helperText}
                                      </span>
                                    )}
                                    {configuredItems.length > 0 && (
                                      <span style={{ color: "#28704b", fontSize: "11px", fontWeight: 800 }}>
                                        ✓ Configured
                                      </span>
                                    )}
                                  </GlassCard>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: "9px",
                            paddingTop: "4px",
                            borderTop: "1px solid var(--template-border)",
                          }}
                        >
                          {saveMessage && (
                            <span style={{ marginRight: "auto", color: "#28704b", fontSize: "12px", fontWeight: 800 }}>
                              {saveMessage}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={persistMenu}
                            style={{ minHeight: "40px", padding: "0 16px", border: "1px solid var(--template-border)", borderRadius: "10px", background: "var(--template-surface)", color: "var(--template-text)", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}
                          >
                            SAVE
                          </button>
                          <button
                            type="button"
                            onClick={handleMenuConfirm}
                            style={{ minHeight: "40px", padding: "0 16px", border: 0, borderRadius: "10px", background: "var(--template-text)", color: isDarkTemplate ? "#18212b" : "#ffffff", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}
                          >
                            CONFIRM
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {configurationTarget && (
                <MenuItemConfigurator
                  key={`${configurationTarget.categoryName}-${configurationTarget.foodType}`}
                  categoryName={configurationTarget.categoryName}
                  foodType={configurationTarget.foodType}
                  items={menuItemsByCategory[`${configurationTarget.categoryName}-${configurationTarget.foodType}`] ?? []}
                  onItemsChange={(items) =>
                    setMenuItemsByCategory((current) => ({
                      ...current,
                      [`${configurationTarget.categoryName}-${configurationTarget.foodType}`]: items,
                    }))
                  }
                  onClose={() => setConfigurationTarget(null)}
                  isDark={isDarkTemplate}
                  onConfirm={() => {
                    const { categoryName, foodType } = configurationTarget;
                    setSelectedCategories((current) => ({ ...current, [categoryName]: true }));
                    if (foodType === "Veg" || foodType === "Non-Veg") {
                      const dietKey = foodType === "Veg" ? "veg" : "nonVeg";
                      setSelectedDietByCategory((current) => ({
                        ...current,
                        [categoryName]: {
                          ...(current[categoryName] ?? { veg: false, nonVeg: false }),
                          [dietKey]: true,
                        },
                      }));
                    }
                    setConfigurationTarget(null);
                  }}
                />
              )}

              {(screen === "template1" || screen === "template2" || screen === "template3" || screen === "template4" || screen === "template5" || screen === "template6") && !configurationTarget && workflowStage !== "builder" && (
                <MenuPreview
                  sections={categorySections}
                  itemsByCategory={menuItemsByCategory}
                  restaurantName={restaurantConfig.restaurantName ?? ""}
                  tagline={restaurantConfig.tagline ?? ""}
                  sent={workflowStage === "sent"}
                  isDark={isDarkTemplate}
                  onDashboard={() => {
                    if (persistMenu()) openDashboard();
                  }}
                  onEdit={() => {
                    setWorkflowStage("builder");
                    setSaveMessage("");
                  }}
                  onSend={() => {
                    if (persistMenu()) setWorkflowStage("sent");
                  }}
                />
              )}
            </div>
          ) : (
            <BeamsBackground>
              <div
                style={{
                  width: "1024px",
                  height: "600px",
                  overflowY: "hidden",
                  overflowX: "hidden",
                  scrollbarWidth: "none",
                }}
              >
                <AppleCardCarousel
                  onTemplate3Select={() => {
                    handleTemplateSelect("template3");
                  }}
                  onTemplate1Select={() => {
                    handleTemplateSelect("template1");
                  }}
                  onTemplate2Select={() => {
                    handleTemplateSelect("template2");
                  }}
                  onTemplate4Select={() => {
                    handleTemplateSelect("template4");
                  }}
                  onTemplate5Select={() => {
                    handleTemplateSelect("template5");
                  }}
                  onTemplate6Select={() => {
                    handleTemplateSelect("template6");
                  }}
                />
              </div>
            </BeamsBackground>
          )}
        </div>
        {templateAccessRequest && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="template-access-title"
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 50,
              display: "grid",
              placeItems: "center",
              padding: "24px",
              background: "rgba(4, 12, 17, 0.76)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)",
            }}
          >
            <form
              onSubmit={authorizeTemplateAccess}
              style={{
                width: "100%",
                maxWidth: "390px",
                display: "grid",
                gap: "11px",
                padding: "26px",
                border: "1px solid rgba(255,255,255,0.35)",
                borderRadius: "18px",
                color: "#fff",
                background: "rgba(13, 29, 36, 0.96)",
                boxShadow: "0 20px 56px rgba(0,0,0,0.32)",
                fontFamily: "'Space Grotesk', sans-serif",
              }}
            >
              <div>
                <h2 id="template-access-title" style={{ margin: 0, fontSize: "18px", fontWeight: 800 }}>Operator authorization</h2>
                <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.7)", fontSize: "11px" }}>
                  {templateAccessRequest === "dashboard-control"
                    ? "Enter the demo operator credentials to access robot control."
                    : "Enter the demo operator credentials to access menu and template settings."}
                </p>
              </div>
              <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
                Email ID
                <input type="email" autoComplete="email" autoFocus value={templateAccessUser} onChange={(event) => setTemplateAccessUser(event.target.value)} style={{ minHeight: "38px", padding: "0 10px", border: "1px solid rgba(255,255,255,0.25)", borderRadius: "8px", color: "#fff", background: "rgba(255,255,255,0.08)", font: "inherit" }} />
              </label>
              <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
                Password
                <input autoComplete="current-password" type="password" value={templateAccessPassword} onChange={(event) => setTemplateAccessPassword(event.target.value)} style={{ minHeight: "38px", padding: "0 10px", border: "1px solid rgba(255,255,255,0.25)", borderRadius: "8px", color: "#fff", background: "rgba(255,255,255,0.08)", font: "inherit" }} />
              </label>
              <span style={{ color: "rgba(255,255,255,0.65)", fontSize: "10px" }}>Demo only · Email: operator@example.com · Password: demo</span>
              {templateAccessMessage && <span role="alert" style={{ color: "#ffaaa0", fontSize: "11px" }}>{templateAccessMessage}</span>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
                <button type="button" onClick={() => setTemplateAccessRequest(null)} style={{ minHeight: "36px", padding: "0 14px", border: "1px solid rgba(255,255,255,0.24)", borderRadius: "8px", color: "#fff", background: "transparent", font: "inherit", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}>Cancel</button>
                <button type="submit" style={{ minHeight: "36px", padding: "0 14px", border: 0, borderRadius: "8px", color: "#fff", background: "#28704b", font: "inherit", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>Continue</button>
              </div>
            </form>
          </div>
        )}
      </div>
      {isTemplateLoading && (
        <div
          role="status"
          aria-label="Loading selected template"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "grid",
            placeItems: "center",
            background: "rgba(0, 0, 0, 0.32)",
            pointerEvents: "auto",
          }}
        >
          <UniqueLoading variant="morph" size="lg" />
        </div>
      )}
    </>
  );
}

export default App;
