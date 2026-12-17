import { Component as BeamsBackground } from "@/components/ui/beams-background";
import template1Background from "../template1_bg.png";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Dashboard } from "@/components/ui/dashboard";
import { type ManagedMenu, type ManagedTemplate, type MenuSection, type TemplateId } from "@/components/ui/menu-management";
import {
  apiAuthMe,
  apiGetMenus,
  apiLogin,
  apiLogout,
  apiSaveMenu,
  apiSignup,
  apiUpdateProfile,
  type OwnerProfile,
} from "@/lib/api";
import GlassCard from "@/components/ui/glass-card";
import MenuItemConfigurator, { type MenuItem } from "@/components/ui/menu-item-configurator";
import MenuPreview from "@/components/ui/menu-preview";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";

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
  template2: template1Background,
  template3: template1Background,
  template4: template1Background,
  template5: template1Background,
  template6: template1Background,
};

function isTemplateScreen(value: string | null): value is TemplateScreen {
  return value !== null && Object.prototype.hasOwnProperty.call(templateBackgrounds, value);
}

const emptyRestaurantConfig: RestaurantConfig = {
  restaurantName: "",
  tagline: "",
  description: "",
  highlight: "",
};

function App() {
  const [screen, setScreen] = useState<"auth" | TemplateScreen>("auth");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [isAuthSubmitting, setIsAuthSubmitting] = useState(false);
  const [templateAccessRequest, setTemplateAccessRequest] = useState<"dashboard-control" | null>(null);
  const [controlAccessToken, setControlAccessToken] = useState(0);
  const [templateAccessUser, setTemplateAccessUser] = useState("");
  const [templateAccessPassword, setTemplateAccessPassword] = useState("");
  const [templateAccessMessage, setTemplateAccessMessage] = useState("");
  const [isDashboard, setIsDashboard] = useState(
    () => window.location.pathname.replace(/\/+$/, "") === "/dashboard",
  );
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateScreen>("template1");
  const [ownerLogoUrl, setOwnerLogoUrl] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string>("main-menu");
  const [restaurantConfig, setRestaurantConfig] = useState<RestaurantConfig>(emptyRestaurantConfig);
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
  const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({});
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [selectedDietByCategory, setSelectedDietByCategory] = useState<
    Record<string, { veg: boolean; nonVeg: boolean }>
  >({});
  const [menuItemsByCategory, setMenuItemsByCategory] = useState<Record<string, MenuItem[]>>({});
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

  const hydrateFromOwnerAndMenus = async (owner: OwnerProfile): Promise<TemplateScreen> => {
    const nextTemplate: TemplateScreen = isTemplateScreen(owner.selectedTemplate)
      ? owner.selectedTemplate
      : "template1";
    setRestaurantConfig({
      restaurantName: owner.restaurantName ?? "",
      tagline: owner.tagline ?? "",
      description: owner.description ?? "",
      highlight: owner.highlight ?? "",
      nameFontStyle: owner.nameFontStyle ?? "elegant",
    });
    setOwnerLogoUrl(owner.logoUrl ?? null);
    setSelectedTemplate(nextTemplate);

    try {
      const { menus, activeMenuId: resolvedActiveId } = await apiGetMenus();
      const activeMenu = menus.find((menu) => menu.id === resolvedActiveId) ?? menus[0];
      if (activeMenu) {
        setActiveMenuId(activeMenu.id);
        setMenuSections(activeMenu.sections.length > 0 ? activeMenu.sections : defaultCategorySections);
        setSelectedCategories(activeMenu.selectedCategories ?? {});
        setSelectedDietByCategory(activeMenu.selectedDietByCategory ?? {});
        setMenuItemsByCategory(activeMenu.itemsByCategory ?? {});
      }
    } catch (error) {
      console.error("Could not load menus from MongoDB.", error);
    }

    return nextTemplate;
  };

  useEffect(() => {
    let active = true;
    void apiAuthMe()
      .then(async ({ owner }) => {
        if (!active) return;
        const nextTemplate = await hydrateFromOwnerAndMenus(owner);
        if (!active) return;
        const onDashboardPath = window.location.pathname.replace(/\/+$/, "") === "/dashboard";
        if (owner.menuSetupCompleted || onDashboardPath) {
          openDashboard();
        } else {
          setWorkflowStage("builder");
          setScreen(nextTemplate);
        }
      })
      .catch(() => {
        // No active session cookie or MongoDB unavailable; remain on auth screen.
      });
    return () => {
      active = false;
    };
  }, []);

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

  const handleAuthSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = authEmail.trim().toLowerCase();
    const password = authPassword;

    if (!email || !email.includes("@")) {
      setAuthError("Enter a valid email ID.");
      return;
    }
    if (!password) {
      setAuthError("Enter your password.");
      return;
    }

    setIsAuthSubmitting(true);
    setAuthError("");
    try {
      if (authMode === "signup") {
        const { owner } = await apiSignup({ email, password });
        const nextTemplate = await hydrateFromOwnerAndMenus(owner);
        setWorkflowStage("builder");
        setScreen(nextTemplate);
      } else {
        const { owner } = await apiLogin({ email, password });
        await hydrateFromOwnerAndMenus(owner);
        openDashboard();
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const navigateFromDashboard = (_destination: string) => {
    window.history.pushState({}, "", "/");
    setIsDashboard(false);
    setScreen(selectedTemplate);
  };

  const requestTemplateAccess = (request: "dashboard-control") => {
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
    if (request === "dashboard-control") {
      setControlAccessToken((token) => token + 1);
    }
  };

  const persistMenu = async (): Promise<boolean> => {
    try {
      await apiSaveMenu(activeMenuId, {
        name: restaurantConfig.restaurantName ? `${restaurantConfig.restaurantName} Menu` : "Main Menu",
        templateId: selectedTemplate,
        sections: menuSections,
        selectedCategories,
        selectedDietByCategory,
        itemsByCategory: menuItemsByCategory,
        setActive: true,
      });
    } catch (error) {
      console.error("Could not save the initialization menu.", error);
      setSaveMessage(error instanceof Error ? error.message : "Could not save menu to MongoDB.");
      return false;
    }
    setSaveMessage("Menu saved");
    return true;
  };

  const handleMenuConfirm = async () => {
    if (!Object.values(menuItemsByCategory).some((items) => items.length > 0)) {
      setSaveMessage("Add at least one menu item before confirming");
      return;
    }
    if (!(await persistMenu())) return;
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
        Full-screen HMI Canvas
      */}
      <div
        style={{
          width: "100vw",
          height: "100vh",
          position: "relative",
          background: "#0a0a0a",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            overflow: "hidden",
          }}
        >
          {isDashboard ? (
            <Dashboard
              config={restaurantConfig}
              logoFile={null}
              logoUrl={ownerLogoUrl}
              onConfigChange={(updates) => setRestaurantConfig((current) => ({ ...current, ...updates }))}
              defaultMenu={defaultMenu}
              menuTemplates={availableTemplates}
              onActiveMenuChange={(menu, baseTemplate) => {
                setActiveMenuId(menu.id);
                setSelectedTemplate(baseTemplate);
                setScreen(baseTemplate);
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
                void apiLogout().catch(() => {});
                window.history.pushState({}, "", "/");
                setIsDashboard(false);
                setAuthPassword("");
                setAuthError("");
                setRestaurantConfig(emptyRestaurantConfig);
                setOwnerLogoUrl(null);
                setActiveMenuId("main-menu");
                setMenuSections(defaultCategorySections);
                setSelectedCategories({});
                setSelectedDietByCategory({});
                setMenuItemsByCategory({});
                setScreen("auth");
                setSelectedTemplate("template1");
                setWorkflowStage("builder");
              }}
            />
          ) : screen === "auth" ? (
            <BeamsBackground>
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  padding: "24px",
                  overflowY: "auto",
                }}
              >
                <form
                  onSubmit={handleAuthSubmit}
                  style={{
                    width: "100%",
                    maxWidth: "440px",
                    padding: "24px 26px 22px",
                    border: "1px solid rgba(255, 255, 255, 0.45)",
                    borderRadius: "24px",
                    background: "rgba(255, 255, 255, 0.13)",
                    backdropFilter: "blur(18px) saturate(135%)",
                    WebkitBackdropFilter: "blur(18px) saturate(135%)",
                    boxShadow: "0 20px 60px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.65)",
                    color: "#ffffff",
                  }}
                >
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "6px",
                      padding: "4px",
                      borderRadius: "12px",
                      background: "rgba(255, 255, 255, 0.12)",
                      border: "1px solid rgba(255, 255, 255, 0.22)",
                      marginBottom: "18px",
                    }}
                  >
                    {(["login", "signup"] as const).map((mode) => {
                      const active = authMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setAuthMode(mode);
                            setAuthError("");
                          }}
                          style={{
                            minHeight: "36px",
                            border: 0,
                            borderRadius: "9px",
                            background: active ? "#ffffff" : "transparent",
                            color: active ? "#111827" : "#ffffff",
                            font: "inherit",
                            fontSize: "12px",
                            fontWeight: 800,
                            letterSpacing: "0.06em",
                            textTransform: "uppercase",
                            cursor: "pointer",
                            transition: "all 0.18s ease",
                          }}
                        >
                          {mode === "login" ? "Login" : "Sign Up"}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ marginBottom: "16px" }}>
                    <h1 style={{ margin: 0, fontSize: "26px", lineHeight: 1.05, fontWeight: 700, letterSpacing: "-0.03em", color: "#ffffff" }}>
                      {authMode === "login" ? "Operator Login" : "Create Account"}
                    </h1>
                    <p style={{ margin: "5px 0 0", fontSize: "12px", color: "rgba(255, 255, 255, 0.72)" }}>
                      {authMode === "login"
                        ? "Sign in to open the menu builder."
                        : "Enter your account and restaurant details to continue."}
                    </p>
                  </div>

                  <div style={{ display: "grid", gap: "12px" }}>
                    <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.05em" }}>
                      <span>EMAIL ID <span style={{ color: "#ef4444" }}>*</span></span>
                      <input
                        type="email"
                        autoComplete="email"
                        value={authEmail}
                        onChange={(event) => {
                          setAuthEmail(event.target.value);
                          setAuthError("");
                        }}
                        placeholder="owner@canteen.com"
                        style={{
                          width: "100%",
                          minHeight: "38px",
                          padding: "0 12px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.85)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "13px",
                          outline: "none",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700, color: "#ffffff", letterSpacing: "0.05em" }}>
                      <span>PASSWORD <span style={{ color: "#ef4444" }}>*</span></span>
                      <input
                        type="password"
                        autoComplete={authMode === "login" ? "current-password" : "new-password"}
                        value={authPassword}
                        onChange={(event) => {
                          setAuthPassword(event.target.value);
                          setAuthError("");
                        }}
                        placeholder={authMode === "login" ? "Enter password" : "Create a password"}
                        style={{
                          width: "100%",
                          minHeight: "38px",
                          padding: "0 12px",
                          border: "1px solid rgba(255,255,255,0.34)",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.85)",
                          color: "#111827",
                          font: "inherit",
                          fontSize: "13px",
                          outline: "none",
                        }}
                      />
                    </label>
                  </div>

                  {authError && (
                    <p role="alert" style={{ margin: "10px 0 0", fontSize: "12px", fontWeight: 700, color: "#fca5a5" }}>
                      {authError}
                    </p>
                  )}

                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
                    <button
                      type="submit"
                      disabled={isAuthSubmitting}
                      style={{
                        width: "100%",
                        minHeight: "40px",
                        padding: "0 18px",
                        border: 0,
                        borderRadius: "11px",
                        background: "#ffffff",
                        color: "#111827",
                        font: "inherit",
                        fontSize: "13px",
                        fontWeight: 800,
                        letterSpacing: "0.06em",
                        cursor: isAuthSubmitting ? "wait" : "pointer",
                        opacity: isAuthSubmitting ? 0.75 : 1,
                      }}
                    >
                      {isAuthSubmitting
                        ? authMode === "login"
                          ? "LOGGING IN..."
                          : "SIGNING UP..."
                        : authMode === "login"
                          ? "LOGIN"
                          : "SIGN UP"}
                    </button>
                  </div>
                </form>
              </div>
            </BeamsBackground>
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "18px 40px",
                gap: "10px",
                backgroundImage: `url(${templateBackgrounds[screen]})`,
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
                ...templateVars,
              }}
            >
              {!configurationTarget && workflowStage === "builder" && (
                <>
                  {(restaurantConfig.restaurantName || restaurantConfig.tagline) && (
                    <div
                      style={{
                        flexShrink: 0,
                        pointerEvents: "none",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        gap: "2px",
                        padding: "5px 18px 7px",
                        width: "fit-content",
                        maxWidth: "min(1120px, 84vw)",
                        borderRadius: "11px",
                        background: "rgba(255, 255, 255, 0.24)",
                        border: "1px solid rgba(255, 255, 255, 0.34)",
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
                            fontSize: "30px",
                            fontWeight: nameFontWeight,
                            fontStyle: nameFontStyle,
                            lineHeight: 1.05,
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
                            fontSize: "12px",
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
                      width: "min(1120px, 84vw)",
                      height: "min(680px, calc(100vh - 110px))",
                      minHeight: 0,
                      padding: "26px 30px",
                      display: "flex",
                      flexDirection: "column",
                      border: "1px solid rgba(255, 255, 255, 0.55)",
                      borderRadius: "26px",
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
                          fontSize: "11px",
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
                          margin: "4px 0 0",
                          fontSize: "30px",
                          lineHeight: 1.05,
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
                                    className="h-[96px] w-full"
                                    onMouseEnter={() => setHoveredCategory(category)}
                                    onMouseLeave={() => setHoveredCategory(null)}
                                    onClick={() => {
                                      if (!section.supportsDiet) {
                                        setConfigurationTarget({ categoryName: category, foodType: "General" });
                                      }
                                    }}
                                    style={{
                                      minHeight: "96px",
                                      padding: isDarkTemplate ? 0 : "15px 20px 15px 24px",
                                      display: "flex",
                                      flexDirection: "column",
                                      justifyContent: "space-between",
                                      border: isDarkTemplate
                                        ? "1px solid rgba(255, 255, 255, 0.35)"
                                        : isCategorySelected || hoveredCategory === category
                                          ? "2px solid var(--template-border)"
                                          : "1px solid var(--template-border)",
                                      borderRadius: "15px",
                                      background: isDarkTemplate
                                        ? "transparent"
                                        : isCategorySelected
                                          ? "rgba(255, 255, 255, 0.78)"
                                          : "rgba(255, 255, 255, 0.56)",
                                      backdropFilter: "blur(10px)",
                                      WebkitBackdropFilter: "blur(10px)",
                                      boxShadow: "0 8px 24px rgba(40, 50, 35, 0.1)",
                                      ...({
                                        "--template-card-content-padding": isDarkTemplate ? "18px 22px" : "0px",
                                      } as CSSProperties),
                                    }}
                                  >
                                    <span
                                      style={{
                                        color: "var(--template-card-text)",
                                        fontSize: "17px",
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
                            onClick={() => {
                              void persistMenu();
                            }}
                            style={{ minHeight: "40px", padding: "0 16px", border: "1px solid var(--template-border)", borderRadius: "10px", background: "var(--template-surface)", color: "var(--template-text)", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}
                          >
                            SAVE
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void handleMenuConfirm();
                            }}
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
                  style={{
                    position: "relative",
                    inset: "auto",
                    width: "min(1120px, 84vw)",
                    height: "min(700px, calc(100vh - 84px))",
                    padding: "26px 30px",
                    borderRadius: "26px",
                  }}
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

              {!configurationTarget && workflowStage !== "builder" && (
                <MenuPreview
                  sections={categorySections}
                  itemsByCategory={menuItemsByCategory}
                  restaurantName={restaurantConfig.restaurantName ?? ""}
                  tagline={restaurantConfig.tagline ?? ""}
                  sent={workflowStage === "sent"}
                  isDark={isDarkTemplate}
                  style={{
                    position: "relative",
                    inset: "auto",
                    width: "min(1120px, 84vw)",
                    height: "min(700px, calc(100vh - 84px))",
                    padding: "26px 30px",
                    borderRadius: "26px",
                  }}
                  onDashboard={() => {
                    void persistMenu().then(async (saved) => {
                      if (!saved) return;
                      await apiUpdateProfile({ menuSetupCompleted: true }).catch(() => {});
                      openDashboard();
                    });
                  }}
                  onEdit={() => {
                    setWorkflowStage("builder");
                    setSaveMessage("");
                  }}
                  onSend={() => {
                    void persistMenu().then(async (saved) => {
                      if (!saved) return;
                      await apiUpdateProfile({ menuSetupCompleted: true }).catch(() => {});
                      setWorkflowStage("sent");
                    });
                  }}
                />
              )}
            </div>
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
                  Enter the demo operator credentials to access robot control.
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
    </>
  );
}

export default App;
