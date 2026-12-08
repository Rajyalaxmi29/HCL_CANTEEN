import React, { useMemo, useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Eye,
  Pencil,
  EyeOff,
  ImagePlus,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { Button } from "@/components/ui/button";
import GlassCard from "@/components/ui/glass-card";
import MenuItemConfigurator, { type MenuItem } from "@/components/ui/menu-item-configurator";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";
import MenuPreview from "@/components/ui/menu-preview";
import { RestaurantSuccess } from "@/components/ui/restaurant-success";
import template1Preview from "../../../template1.png";
import template2Preview from "../../../template2.png";
import template3Preview from "../../../template3.png";
import template4Preview from "../../../template4.png";
import template5Preview from "../../../template5.png";
import template6Preview from "../../../template6.png";

import { getTemplateTheme, type TemplateTheme } from "@/lib/template-themes";

export type TemplateId = "template1" | "template2" | "template3" | "template4" | "template5" | "template6";

export interface MenuSection {
  title: string;
  categories: string[];
  supportsDiet: boolean;
  helperText: string;
}

export interface ManagedMenu {
  id: string;
  name: string;
  templateId: string;
  sections: MenuSection[];
  selectedCategories: Record<string, boolean>;
  selectedDietByCategory: Record<string, { veg: boolean; nonVeg: boolean }>;
  itemsByCategory: Record<string, MenuItem[]>;
  isDemoData?: boolean;
}

export interface ManagedTemplate {
  id: string;
  name: string;
  baseTemplate: TemplateId;
}

type MenuManagementOption = "landing" | "view" | "edit" | "change-template" | "new-menu" | "new-template";
type NewMenuStage = "template" | "builder" | "review" | "preview" | "success";

interface MenuManagementProps {
  defaultMenu: ManagedMenu;
  templates: ManagedTemplate[];
  onActiveMenuChange: (menu: ManagedMenu, baseTemplate: TemplateId) => void;
  onDirtyChange: (dirty: boolean) => void;
  initialOption?: MenuManagementOption;
  templateId?: string;
  isDark: boolean;
  foreground: string;
  muted: string;
  border: string;
  surface: string;
}

interface StoredManagement {
  menus: ManagedMenu[];
  templates: ManagedTemplate[];
  activeMenuId: string;
}

interface LegacyBuilderState extends Partial<ManagedMenu> {
  menuItemsByCategory?: Record<string, MenuItem[]>;
}

const BUILT_IN_TEMPLATES: ManagedTemplate[] = [
  { id: "template1", name: "Classic", baseTemplate: "template1" },
  { id: "template2", name: "Modern", baseTemplate: "template2" },
  { id: "template3", name: "Midnight", baseTemplate: "template3" },
  { id: "template4", name: "Fresh", baseTemplate: "template4" },
  { id: "template5", name: "Elegant", baseTemplate: "template5" },
  { id: "template6", name: "Minimal", baseTemplate: "template6" },
];

const TEMPLATE_PREVIEWS: Record<TemplateId, string> = {
  template1: template1Preview,
  template2: template2Preview,
  template3: template3Preview,
  template4: template4Preview,
  template5: template5Preview,
  template6: template6Preview,
};

const STORAGE_KEY = "roboworkz.restaurant-management.v1";
const BUILDER_STORAGE_KEY = "menuBuilderState";
const TEMPLATE_STORAGE_KEY = "selectedRestaurantTemplate";

function isTemplateId(value: string): value is TemplateId {
  return BUILT_IN_TEMPLATES.some((template) => template.baseTemplate === value);
}

function cloneMenu(menu: ManagedMenu): ManagedMenu {
  return JSON.parse(JSON.stringify(menu)) as ManagedMenu;
}

const DEMO_DISHES: Array<Pick<MenuItem, "category" | "foodType" | "name" | "description" | "price">> = [
  { category: "Starters", foodType: "Veg", name: "Paneer Tikka", description: "Char-grilled paneer with peppers and house spices.", price: "280" },
  { category: "Starters", foodType: "Veg", name: "Crispy Corn", description: "Golden corn tossed with chilli, herbs, and lime.", price: "190" },
  { category: "Starters", foodType: "Non-Veg", name: "Chicken Tikka", description: "Yogurt-marinated chicken roasted in the tandoor.", price: "320" },
  { category: "Chinese", foodType: "Veg", name: "Veg Manchurian", description: "Vegetable dumplings in a tangy Indo-Chinese sauce.", price: "240" },
  { category: "Chinese", foodType: "Veg", name: "Hakka Noodles", description: "Wok-tossed noodles with crisp vegetables.", price: "220" },
  { category: "Chinese", foodType: "Non-Veg", name: "Chicken Fried Rice", description: "Wok-fried rice with chicken, egg, and spring onion.", price: "290" },
  { category: "Biryani", foodType: "Veg", name: "Vegetable Dum Biryani", description: "Fragrant basmati rice layered with seasonal vegetables.", price: "310" },
  { category: "Biryani", foodType: "Non-Veg", name: "Hyderabadi Chicken Biryani", description: "Chicken and basmati rice slow-cooked with dum spices.", price: "390" },
  { category: "Main Course", foodType: "Veg", name: "Paneer Butter Masala", description: "Paneer in a creamy tomato and cashew gravy.", price: "330" },
  { category: "Main Course", foodType: "Non-Veg", name: "Butter Chicken", description: "Tandoori chicken simmered in a rich tomato gravy.", price: "410" },
  { category: "Soups", foodType: "Veg", name: "Tomato Basil Soup", description: "Slow-simmered tomato soup finished with fresh basil.", price: "160" },
  { category: "Soups", foodType: "Non-Veg", name: "Chicken Hot & Sour Soup", description: "A warming broth with chicken, vegetables, and pepper.", price: "190" },
  { category: "Indian Breads", foodType: "Veg", name: "Butter Naan", description: "Soft tandoor-baked naan brushed with butter.", price: "70" },
  { category: "Indian Breads", foodType: "Veg", name: "Garlic Naan", description: "Tandoor-baked naan topped with garlic and coriander.", price: "90" },
  { category: "Desserts", foodType: "General", name: "Gulab Jamun", description: "Warm milk dumplings soaked in cardamom syrup.", price: "120" },
  { category: "Desserts", foodType: "General", name: "Chocolate Brownie", description: "Warm chocolate brownie served with vanilla cream.", price: "180" },
  { category: "Beverages", foodType: "General", name: "Masala Chai", description: "Freshly brewed tea with milk and warming spices.", price: "80" },
  { category: "Beverages", foodType: "General", name: "Fresh Lime Soda", description: "Fresh lime with soda, served sweet or salted.", price: "100" },
  { category: "Mocktails", foodType: "General", name: "Virgin Mojito", description: "Mint, lime, and soda over crushed ice.", price: "170" },
  { category: "Mocktails", foodType: "General", name: "Blue Lagoon", description: "A bright citrus cooler with lemon and soda.", price: "180" },
];

function seedDemoMenu(menu: ManagedMenu): ManagedMenu {
  if (Object.values(menu.itemsByCategory).some((items) => items.length > 0)) return menu;

  const sections = menu.sections.map((section) =>
    section.title === "FOOD" && !section.categories.includes("Indian Breads")
      ? { ...section, categories: [...section.categories, "Indian Breads"] }
      : section,
  );
  const selectedCategories = { ...menu.selectedCategories };
  const selectedDietByCategory = { ...menu.selectedDietByCategory };
  const itemsByCategory = { ...menu.itemsByCategory };
  const dietCategories = new Set(sections.filter((section) => section.supportsDiet).flatMap((section) => section.categories));
  const demoCategories = new Set(DEMO_DISHES.map((dish) => dish.category));

  for (const category of demoCategories) {
    selectedCategories[category] = true;
    if (dietCategories.has(category)) selectedDietByCategory[category] = { veg: true, nonVeg: true };
  }

  DEMO_DISHES.forEach((dish, index) => {
    const key = `${dish.category}-${dietCategories.has(dish.category) ? dish.foodType : "General"}`;
    const item: MenuItem = {
      id: `demo-${index + 1}`,
      name: dish.name,
      description: dish.description,
      price: dish.price,
      serves: "",
      highlights: [],
      recommendation: "",
      foodTags: [],
      category: dish.category,
      foodType: dietCategories.has(dish.category) ? dish.foodType : "General",
      addOns: [],
    };
    itemsByCategory[key] = [...(itemsByCategory[key] ?? []), item];
  });

  return { ...menu, sections, selectedCategories, selectedDietByCategory, itemsByCategory, isDemoData: true };
}

function mergeInitializationImages(menu: ManagedMenu, initializationMenu: ManagedMenu): ManagedMenu {
  const itemsByCategory = { ...menu.itemsByCategory };
  const initializationImagesById = new Map<string, string>();
  const initializationImagesByName = new Map<string, string>();
  const initializationImagesByCategory = new Map<string, string>();
  for (const item of Object.values(initializationMenu.itemsByCategory).flat()) {
    if (!item.image) continue;
    initializationImagesById.set(item.id, item.image);
    initializationImagesByName.set(
      `${item.category.trim().toLocaleLowerCase()}|${item.foodType.trim().toLocaleLowerCase()}|${item.name.trim().toLocaleLowerCase()}`,
      item.image,
    );
    initializationImagesByCategory.set(
      `${item.category.trim().toLocaleLowerCase()}|${item.name.trim().toLocaleLowerCase()}`,
      item.image,
    );
  }
  let changed = false;

  for (const [categoryKey, items] of Object.entries(menu.itemsByCategory)) {
    const mergedItems = items.map((item) => {
      if (item.image) return item;
      const image = initializationImagesById.get(item.id)
        ?? initializationImagesByName.get(
          `${item.category.trim().toLocaleLowerCase()}|${item.foodType.trim().toLocaleLowerCase()}|${item.name.trim().toLocaleLowerCase()}`,
        )
        ?? initializationImagesByCategory.get(
          `${item.category.trim().toLocaleLowerCase()}|${item.name.trim().toLocaleLowerCase()}`,
        );
      if (!image) return item;
      changed = true;
      return { ...item, image };
    });
    itemsByCategory[categoryKey] = mergedItems;
  }
  return changed ? { ...menu, itemsByCategory } : menu;
}

function readStoredManagement(defaultMenu: ManagedMenu, templates: ManagedTemplate[]): StoredManagement {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        "menus" in parsed &&
        Array.isArray(parsed.menus) &&
        "templates" in parsed &&
        Array.isArray(parsed.templates) &&
        "activeMenuId" in parsed &&
        typeof parsed.activeMenuId === "string"
      ) {
        const stored = parsed as StoredManagement;
        if (stored.menus.length > 0 && stored.menus.some((m) => m.id === stored.activeMenuId)) {
          const defaultMenuName = defaultMenu.name.trim().toLocaleLowerCase();
          const menus = stored.menus.map((menu) => {
            const seededMenu = seedDemoMenu(menu);
            return menu.id === defaultMenu.id || menu.name.trim().toLocaleLowerCase() === defaultMenuName || menu.isDemoData
              ? mergeInitializationImages(seededMenu, defaultMenu)
              : seededMenu;
          });
          return { ...stored, menus };
        }
      }
    }
    const legacy = localStorage.getItem(BUILDER_STORAGE_KEY);
    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);
      if (typeof parsed === "object" && parsed !== null) {
        const value = parsed as LegacyBuilderState;
        const migrated: ManagedMenu = {
          ...cloneMenu(defaultMenu),
          ...(value.selectedCategories ? { selectedCategories: value.selectedCategories } : {}),
          ...(value.selectedDietByCategory ? { selectedDietByCategory: value.selectedDietByCategory } : {}),
          ...((value.itemsByCategory ?? value.menuItemsByCategory)
            ? { itemsByCategory: value.itemsByCategory ?? value.menuItemsByCategory }
            : {}),
        };
        const seededMenu = seedDemoMenu(migrated);
        return { menus: [seededMenu], templates, activeMenuId: seededMenu.id };
      }
    }
    const seededMenu = seedDemoMenu(cloneMenu(defaultMenu));
    return { menus: [seededMenu], templates, activeMenuId: seededMenu.id };
  } catch (error) {
    console.error("Could not load saved menu management data; using the existing menu.", error);
    return { menus: [cloneMenu(defaultMenu)], templates, activeMenuId: defaultMenu.id };
  }
}

function countMenuItems(menu: ManagedMenu): number {
  return Object.values(menu.itemsByCategory).reduce((acc, items) => acc + items.length, 0);
}

export const MenuManagement: React.FC<MenuManagementProps> = ({
  defaultMenu,
  templates: builtInTemplates,
  onActiveMenuChange,
  onDirtyChange,
  initialOption,
  templateId,
  isDark,
  foreground,
  muted,
  border,
  surface,
}) => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem("menu_operator_authorized") === "true";
  });
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Data & Draft State
  const [stored, setStored] = useState(() => readStoredManagement(defaultMenu, builtInTemplates));
  const activeMenu = stored.menus.find((m) => m.id === stored.activeMenuId) ?? stored.menus[0] ?? defaultMenu;
  const [draft, setDraft] = useState<ManagedMenu>(() => initialOption === "new-menu"
    ? {
        id: `menu-${Date.now()}`,
        name: `New Menu ${stored.menus.length + 1}`,
        templateId: defaultMenu.templateId,
        sections: defaultMenu.sections.map((section) => ({ ...section, categories: [...section.categories] })),
        selectedCategories: {},
        selectedDietByCategory: {},
        itemsByCategory: {},
      }
    : cloneMenu(activeMenu));
  const [option, setOption] = useState<MenuManagementOption>(initialOption ?? "landing");
  const [newMenuStage, setNewMenuStage] = useState<NewMenuStage>("template");

  // Active Category & Configurator State
  const [activeCategorySection, setActiveCategorySection] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [configurationTarget, setConfigurationTarget] = useState<{
    categoryName: string;
    foodType: string;
  } | null>(null);

  // Modals & Secondary Options State
  const [pendingTemplate, setPendingTemplate] = useState<ManagedTemplate | null>(null);
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  useEffect(() => {
    if (!carouselApi) return;
    const update = () => {
      setCanScrollPrev(carouselApi.canScrollPrev());
      setCanScrollNext(carouselApi.canScrollNext());
    };
    update();
    carouselApi.on("select", update);
    carouselApi.on("reInit", update);
    return () => {
      carouselApi.off("select", update);
      carouselApi.off("reInit", update);
    };
  }, [carouselApi]);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySection, setNewCategorySection] = useState("FOOD");
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState("");
  const [newTemplateBase, setNewTemplateBase] = useState<TemplateId>("template1");
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [notification, setNotification] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    const defaultMenuName = defaultMenu.name.trim().toLocaleLowerCase();
    let changed = false;
    const menus = stored.menus.map((menu) => {
      if (menu.id !== defaultMenu.id && menu.name.trim().toLocaleLowerCase() !== defaultMenuName && !menu.isDemoData) return menu;
      const merged = mergeInitializationImages(menu, defaultMenu);
      if (merged !== menu) changed = true;
      return merged;
    });
    if (!changed) return;

    const next = { ...stored, menus };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStored(next);
      setDraft((current) => {
        if (isDirty || current.id !== stored.activeMenuId) return current;
        const active = menus.find((menu) => menu.id === current.id);
        return active ? cloneMenu(active) : current;
      });
    } catch (error) {
      console.error("Could not sync initialization menu images to Dashboard Menu.", error);
      setNotification("Could not update menu images. Browser storage may be full.");
    }
  }, [defaultMenu.id, defaultMenu.name, defaultMenu.itemsByCategory, isDirty, stored]);

  const categorySectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const allTemplates = useMemo(() => {
    const custom = stored.templates.filter((t) => !builtInTemplates.some((b) => b.id === t.id));
    const orderedBuiltIn = [...builtInTemplates].sort((a, b) => {
      const order = ["template3", "template1", "template2", "template4", "template5", "template6"];
      const idxA = order.indexOf(a.baseTemplate);
      const idxB = order.indexOf(b.baseTemplate);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    });
    return [...orderedBuiltIn, ...custom];
  }, [builtInTemplates, stored.templates]);

  // Active theme calculation matching the active template (e.g. brownish for template5)
  const activeBase = useMemo(() => {
    const found = allTemplates.find((t) => t.id === draft.templateId);
    return (found?.baseTemplate ?? draft.templateId ?? templateId ?? "template1") as string;
  }, [allTemplates, draft.templateId, templateId]);

  const currentTheme = useMemo(
    () => getTemplateTheme(option !== "new-menu" && templateId === "template3" ? templateId : activeBase),
    [activeBase, option, templateId],
  );
  const menuIsDark = currentTheme.appearance === "dark";

  // CSS Variables dynamically derived from the active template's glassmorphic theme
  const templateVars: React.CSSProperties = {
    "--template-text": currentTheme.foreground,
    "--template-heading": currentTheme.foreground,
    "--template-muted": currentTheme.muted,
    "--template-border": currentTheme.border,
    "--template-panel": currentTheme.panel,
    "--template-surface": currentTheme.surface,
    "--template-card-text": currentTheme.foreground,
    "--template-card-muted": currentTheme.muted,
    "--template-card-background": currentTheme.tileSurface,
  } as React.CSSProperties;

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authEmail.trim().toLowerCase() === "operator@example.com" && authPassword === "demo") {
      setIsAuthenticated(true);
      sessionStorage.setItem("menu_operator_authorized", "true");
      setAuthError("");
    } else {
      setAuthError("Invalid demo credentials. Check the email ID and password and try again.");
    }
  };

  const persist = (next: StoredManagement, active: ManagedMenu, successMsg: string): boolean => {
    try {
      const selectedTemplate = allTemplates.find((t) => t.id === active.templateId);
      const baseTemplate =
        selectedTemplate?.baseTemplate ?? (isTemplateId(active.templateId) ? active.templateId : "template1");

      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem(
        BUILDER_STORAGE_KEY,
        JSON.stringify({
          selectedCategories: active.selectedCategories,
          selectedDietByCategory: active.selectedDietByCategory,
          menuItemsByCategory: active.itemsByCategory,
        })
      );
      localStorage.setItem(TEMPLATE_STORAGE_KEY, baseTemplate);

      setStored(next);
      setDraft(cloneMenu(active));
      setIsDirty(false);
      onDirtyChange(false);
      setNotification(successMsg);
      onActiveMenuChange(active, baseTemplate);

      setTimeout(() => setNotification(""), 4000);
      return true;
    } catch (err) {
      console.error("Could not save menu data.", err);
      setNotification("Could not save changes. Storage may be full.");
      return false;
    }
  };

  const updateDraft = (updater: (current: ManagedMenu) => ManagedMenu) => {
    setDraft(updater);
    setIsDirty(true);
    onDirtyChange(true);
    setNotification("");
  };

  const selectOption = (nextOption: typeof option) => {
    if (isDirty && !window.confirm("Discard unsaved menu changes?")) return;
    if (isDirty) {
      setIsDirty(false);
      onDirtyChange(false);
    }
    if (nextOption === "new-menu") {
      const template = allTemplates.find((entry) => entry.baseTemplate === defaultMenu.templateId) ?? allTemplates[0];
      setDraft({
        id: `menu-${Date.now()}`,
        name: `New Menu ${stored.menus.length + 1}`,
        templateId: template?.id ?? "template1",
        sections: defaultMenu.sections.map((section) => ({ ...section, categories: [...section.categories] })),
        selectedCategories: {},
        selectedDietByCategory: {},
        itemsByCategory: {},
      });
      setNewMenuStage("template");
      setNotification("");
    } else if (option === "new-menu") {
      setDraft(cloneMenu(activeMenu));
      setNewMenuStage("template");
    }
    setOption(nextOption);
    setPendingTemplate(null);
    setConfigurationTarget(null);
    setNotification("");
  };

  const selectMenu = (menuId: string) => {
    if (isDirty && !window.confirm("Discard unsaved menu changes?")) return;
    const nextMenu = stored.menus.find((m) => m.id === menuId);
    if (!nextMenu) return;
    const next = { ...stored, activeMenuId: menuId };
    persist(next, nextMenu, `Switched to ${nextMenu.name}.`);
  };

  const saveMenu = () => {
    const next = {
      ...stored,
      menus: stored.menus.map((m) => (m.id === draft.id ? cloneMenu(draft) : m)),
    };
    persist(next, draft, "Menu saved successfully.");
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCategoryName.trim();
    if (!name) return;
    if (
      draft.sections.some((s) => s.categories.some((c) => c.toLowerCase() === name.toLowerCase()))
    ) {
      setNotification("That category already exists.");
      return;
    }

    updateDraft((current) => {
      let updatedSections = [...current.sections];
      const targetSecIndex = updatedSections.findIndex((s) => s.title === newCategorySection);
      if (targetSecIndex >= 0) {
        updatedSections[targetSecIndex] = {
          ...updatedSections[targetSecIndex],
          categories: [...updatedSections[targetSecIndex].categories, name],
        };
      } else {
        updatedSections[0] = {
          ...updatedSections[0],
          categories: [...updatedSections[0].categories, name],
        };
      }
      return {
        ...current,
        sections: updatedSections,
        selectedCategories: { ...current.selectedCategories, [name]: true },
      };
    });

    setNewCategoryName("");
    setShowAddCategoryModal(false);
    setNotification(`Added "${name}" to menu.`);
  };

  const removeCategory = (category: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm(`Remove category "${category}" and its items from this menu?`)) return;

    updateDraft((current) => {
      const updatedItems = { ...current.itemsByCategory };
      delete updatedItems[`${category}-Veg`];
      delete updatedItems[`${category}-Non-Veg`];
      delete updatedItems[`${category}-General`];

      const selectedCategories = { ...current.selectedCategories };
      delete selectedCategories[category];

      const selectedDietByCategory = { ...current.selectedDietByCategory };
      delete selectedDietByCategory[category];

      return {
        ...current,
        sections: current.sections.map((s) => ({
          ...s,
          categories: s.categories.filter((c) => c !== category),
        })),
        selectedCategories,
        selectedDietByCategory,
        itemsByCategory: updatedItems,
      };
    });
  };

  const createTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newTemplateName.trim();
    if (!name) return;
    const newTemplateObj: ManagedTemplate = {
      id: `custom-${Date.now()}`,
      name,
      baseTemplate: newTemplateBase,
    };
    const next = { ...stored, templates: [...stored.templates, newTemplateObj] };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStored(next);
      setNewTemplateName("");
      setNotification(`Template "${name}" saved.`);
    } catch {
      setNotification("Could not save template. Storage limit reached.");
    }
  };

  const applyTemplate = () => {
    if (!pendingTemplate) return;
    if (isDirty && !window.confirm("Discard unsaved menu changes and apply this template?")) return;
    const active = { ...activeMenu, templateId: pendingTemplate.id };
    persist(
      { ...stored, menus: stored.menus.map((m) => (m.id === active.id ? active : m)) },
      active,
      `Template "${pendingTemplate.name}" applied. Menu items were preserved.`
    );
    setPendingTemplate(null);
  };

  const handleSelectAndApply = (template: ManagedTemplate) => {
    if (option === "new-menu") {
      updateDraft((current) => ({ ...current, templateId: template.id }));
      setPendingTemplate(null);
      setNewMenuStage("builder");
      setNotification("");
      return;
    }
    if (isDirty && !window.confirm("Discard unsaved menu changes and apply this template?")) return;
    const active = { ...activeMenu, templateId: template.id };
    persist(
      { ...stored, menus: stored.menus.map((m) => (m.id === active.id ? active : m)) },
      active,
      `Template "${template.name}" applied. Menu items were preserved.`
    );
    setPendingTemplate(null);
  };

  const cancelNewMenu = () => {
    if (countMenuItems(draft) > 0 && !window.confirm("Discard this new menu and its items?")) return;
    setDraft(cloneMenu(activeMenu));
    setIsDirty(false);
    onDirtyChange(false);
    setNewMenuStage("template");
    setConfigurationTarget(null);
    setNotification("");
    setOption("landing");
  };

  const continueWithSelectedTemplate = () => {
    const template = pendingTemplate ?? allTemplates.find((entry) => entry.id === draft.templateId);
    if (!template) {
      setNotification("Choose a template before continuing.");
      return;
    }
    handleSelectAndApply(template);
  };

  const validateNewMenu = () => {
    const items = Object.values(draft.itemsByCategory).flat();
    if (items.length === 0) {
      setNotification("Add at least one menu item before reviewing.");
      return false;
    }

    const itemNames = new Set<string>();
    for (const item of items) {
      if (!item.name.trim() || !item.description.trim() || !Number.isFinite(Number(item.price)) || Number(item.price) <= 0) {
        setNotification(`Complete the required name, description, and valid price for "${item.name || "every item"}".`);
        return false;
      }
      const key = `${item.category.trim().toLowerCase()}|${item.name.trim().toLowerCase()}`;
      if (itemNames.has(key)) {
        setNotification(`"${item.name}" is duplicated in ${item.category}.`);
        return false;
      }
      itemNames.add(key);
    }
    setNotification("");
    return true;
  };

  const saveCreatedMenu = () => {
    if (!validateNewMenu()) return;
    const createdMenu = cloneMenu(draft);
    const next = {
      ...stored,
      menus: [...stored.menus, createdMenu],
      activeMenuId: createdMenu.id,
    };
    if (persist(next, createdMenu, "Menu created successfully.")) {
      setNewMenuStage("success");
    }
  };

  const scrollToCategorySection = (title: string) => {
    setActiveCategorySection(title);
    categorySectionRefs.current[title]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // ── Authentication Screen ──
  if (!isAuthenticated) {
    return (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px",
          boxSizing: "border-box",
          ...templateVars,
        }}
      >
        <form
          onSubmit={handleAuthSubmit}
          style={{
            width: "100%",
            maxWidth: "380px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            padding: "28px 32px",
            borderRadius: "24px",
            border: "1px solid rgba(255, 255, 255, 0.45)",
            background: menuIsDark ? "rgba(4, 17, 24, 0.85)" : "rgba(255, 255, 255, 0.75)",
            backdropFilter: "blur(20px) saturate(140%)",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.35)",
            color: menuIsDark ? "#ffffff" : "#111820",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "rgba(40, 112, 75, 0.2)",
                border: "1px solid #28704b",
                display: "grid",
                placeItems: "center",
                color: "#10b981",
              }}
            >
              <Lock size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800 }}>Menu access</h2>
              <p style={{ margin: "2px 0 0", fontSize: "10px", color: menuIsDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)" }}>
                Sign in to view or manage the saved restaurant menu.
              </p>
            </div>
          </div>

          <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
            <span>Email ID</span>
            <input
              type="email"
              autoFocus
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="operator@example.com"
              style={{
                minHeight: "36px",
                padding: "0 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                background: "#ffffff",
                color: "#111827",
                fontSize: "12px",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </label>

          <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
            <span>Password</span>
            <input
              type="password"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder="Password"
              style={{
                minHeight: "36px",
                padding: "0 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 255, 255, 0.3)",
                background: "#ffffff",
                color: "#111827",
                fontSize: "12px",
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </label>

          <div
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              background: "rgba(40, 112, 75, 0.12)",
              border: "1px solid rgba(40, 112, 75, 0.25)",
              fontSize: "9.5px",
              color: menuIsDark ? "#86efac" : "#166534",
            }}
          >
            Demo: <strong>operator@example.com</strong> · Password: <strong>demo</strong>
          </div>

          {authError && (
            <div style={{ color: "#ef4444", fontSize: "10.5px", fontWeight: 600 }}>{authError}</div>
          )}

          <button
            type="submit"
            style={{
              minHeight: "38px",
              marginTop: "4px",
              borderRadius: "10px",
              border: 0,
              background: "#28704b",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(40, 112, 75, 0.35)",
              fontFamily: "inherit",
            }}
          >
            Continue to Menu
          </button>
        </form>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        boxSizing: "border-box",
        overflow: "hidden",
        ...templateVars,
      }}
    >
      {/* ── Main Outer Glassmorphic Card (Matching Image 1) ── */}
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          border: `1px solid ${currentTheme.border}`,
          borderRadius: "24px",
          background: currentTheme.panel,
          backdropFilter: activeBase === "template6" ? "blur(24px) saturate(150%)" : "blur(18px) saturate(135%)",
          WebkitBackdropFilter: activeBase === "template6" ? "blur(24px) saturate(150%)" : "blur(18px) saturate(135%)",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
          color: currentTheme.foreground,
          padding: "20px 26px 16px",
          boxSizing: "border-box",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* ── Top Header Bar ── */}
        <div style={{ flexShrink: 0, marginBottom: "10px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
            <div>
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
                  margin: "3px 0 0",
                  fontSize: "26px",
                  lineHeight: 1.1,
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                  color: "var(--template-text)",
                }}
              >
                {option === "landing"
                  ? "Your restaurant menu"
                  : option === "view"
                  ? "View existing menu"
                  : option === "edit"
                  ? "Choose category"
                  : option === "change-template"
                  ? "Select template"
                  : option === "new-menu"
                  ? newMenuStage === "template"
                    ? "Choose a template"
                    : newMenuStage === "builder"
                    ? "Build your new menu"
                    : newMenuStage === "review"
                    ? "Review and confirm"
                    : newMenuStage === "preview"
                    ? "Final menu preview"
                    : "Menu created successfully"
                  : "Create template"}
              </h1>
            </div>

            {/* Top Right Actions */}
            {option !== "new-menu" && <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "flex-end" }}>
              {/* Active Menu Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "9px", color: "var(--template-muted)", fontWeight: 700 }}>Menu:</span>
                <select
                  value={activeMenu.id}
                  onChange={(e) => selectMenu(e.target.value)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: "16px",
                    border: "1px solid var(--template-border)",
                    background: "rgba(255, 255, 255, 0.12)",
                    color: "var(--template-text)",
                    fontSize: "9.5px",
                    fontWeight: 700,
                    outline: "none",
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  {stored.menus.map((m) => (
                    <option key={m.id} value={m.id} style={{ background: "#111827", color: "#ffffff" }}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              {option === "view" && (
                <button
                  type="button"
                  onClick={() => setOption("landing")}
                  style={{ padding: "4px 10px", borderRadius: "16px", border: "1px solid var(--template-border)", background: "rgba(255, 255, 255, 0.12)", color: "var(--template-text)", fontSize: "9.5px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                >
                  Back to choices
                </button>
              )}
              {option !== "landing" && option !== "view" && (
                <>
                  <button
                    type="button"
                    onClick={() => selectOption("landing")}
                    style={{ padding: "4px 10px", borderRadius: "16px", border: "1px solid var(--template-border)", background: "rgba(255, 255, 255, 0.12)", color: "var(--template-text)", fontSize: "9.5px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                  >
                    Back to choices
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(true)}
                    style={{ padding: "4px 10px", borderRadius: "16px", border: "1px solid var(--template-border)", background: "rgba(255, 255, 255, 0.12)", color: "var(--template-text)", fontSize: "9.5px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", fontFamily: "inherit" }}
                  >
                    <Eye size={12} />
                    Preview
                  </button>
                  {isDirty && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm("Discard all unsaved menu changes?")) return;
                        setDraft(cloneMenu(activeMenu));
                        setIsDirty(false);
                        onDirtyChange(false);
                        setNotification("");
                        setConfigurationTarget(null);
                      }}
                      style={{ padding: "4px 10px", borderRadius: "16px", border: "1px solid var(--template-border)", background: "transparent", color: "var(--template-text)", fontSize: "9.5px", fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Cancel changes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={saveMenu}
                    style={{ padding: "5px 12px", borderRadius: "16px", border: 0, background: "#28704b", color: "#ffffff", fontSize: "10px", fontWeight: 800, cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", boxShadow: "0 2px 8px rgba(40, 112, 75, 0.35)", fontFamily: "inherit" }}
                  >
                    <Save size={12} />
                    Save
                  </button>
                </>
              )}
            </div>}
          </div>

          {/* ── The 4 Menu Options Pill Navigation Bar (Matching Image 1) ── */}
          {option !== "landing" && option !== "view" && option !== "new-menu" && <div
            style={{
              display: "flex",
              gap: "6px",
              overflowX: "auto",
              scrollbarWidth: "none",
              paddingBottom: "2px",
              marginTop: "8px",
            }}
          >
            {[
              { key: "edit", label: "Edit Menu Items" },
              { key: "change-template", label: "Change Template" },
              { key: "new-menu", label: "Create New Menu" },
            ].map((opt) => {
              const isSelected = option === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => selectOption(opt.key as typeof option)}
                  style={{
                    flexShrink: 0,
                    padding: "5px 13px",
                    border: isSelected
                      ? `1.5px solid ${currentTheme.accent}`
                      : `1px solid ${currentTheme.border}`,
                    borderRadius: "20px",
                    background: isSelected ? currentTheme.tileHoverSurface : currentTheme.pillBackground,
                    color: currentTheme.foreground,
                    boxShadow: isSelected ? `inset 0 -2px 0 ${currentTheme.accent}` : "none",
                    font: "inherit",
                    fontSize: "10px",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    minHeight: "28px",
                    transition: "all 0.18s ease",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>}

          {/* Notification toast if any */}
          {notification && (
            <div
              style={{
                marginTop: "6px",
                fontSize: "10px",
                fontWeight: 700,
                color: notification.includes("Could not") ? "#ef4444" : "#10b981",
              }}
            >
              {notification}
            </div>
          )}
        </div>

        {/* ── Main Content Display ── */}
        <div style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden", display: "flex", flexDirection: "column" }}>
          {option === "landing" && (
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                padding: "20px 8px 24px",
                scrollbarWidth: "thin",
              }}
            >
              <div style={{ maxWidth: "740px", width: "100%", margin: "0 auto" }}>
                <p style={{ margin: "0 0 5px", color: "var(--template-muted)", fontSize: "11px", fontWeight: 700 }}>
                  {activeMenu.name} · {countMenuItems(activeMenu)} menu items
                  {activeMenu.isDemoData ? " · Sample menu data" : ""}
                </p>
                <h2 style={{ margin: "0 0 6px", fontSize: "20px", fontWeight: 700, color: "var(--template-text)" }}>What would you like to do?</h2>
                <p style={{ margin: "0 0 18px", color: "var(--template-muted)", fontSize: "12px" }}>
                  View the saved menu or make changes in Menu Builder.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "12px" }}>
                  {[
                    { title: "View Existing Menu", description: "Browse all saved categories, dishes, descriptions, and prices.", icon: Eye, action: () => setOption("view"), label: "View menu" },
                    { title: "Edit Existing Menu", description: "Add dishes, update details or prices, manage images, and save changes.", icon: Pencil, action: () => setOption("edit"), label: "Open Menu Builder" },
                    { title: "Create New Menu", description: "Choose a template and build a separate menu from scratch.", icon: Plus, action: () => selectOption("new-menu"), label: "Create menu" },
                  ].map((choice) => {
                    const Icon = choice.icon;
                    return (
                      <article key={choice.title} style={{ padding: "18px", border: "1px solid var(--template-border)", borderRadius: "16px", background: currentTheme.tileSurface, boxShadow: "0 6px 18px rgba(25, 25, 25, 0.08)" }}>
                        <div style={{ width: "36px", height: "36px", display: "grid", placeItems: "center", borderRadius: "11px", color: currentTheme.accent, background: currentTheme.tileHoverSurface }}>
                          <Icon size={18} />
                        </div>
                        <h3 style={{ margin: "12px 0 5px", fontSize: "15px", color: "var(--template-text)" }}>{choice.title}</h3>
                        <p style={{ minHeight: "36px", margin: "0 0 14px", color: "var(--template-muted)", fontSize: "11px", lineHeight: 1.5 }}>{choice.description}</p>
                        <button type="button" onClick={choice.action} style={{ minHeight: "34px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 12px", border: 0, borderRadius: "9px", background: "#28704b", color: "#fff", font: "inherit", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>
                          {choice.label} <ChevronRight size={14} />
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {option === "view" && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", padding: "2px 2px 12px" }}>
                <div>
                  <h2 style={{ margin: 0, color: "var(--template-text)", fontSize: "17px" }}>{activeMenu.name}</h2>
                  <p style={{ margin: "3px 0 0", color: "var(--template-muted)", fontSize: "10px" }}>
                    {countMenuItems(activeMenu)} dishes{activeMenu.isDemoData ? " · Sample menu data" : ""}
                  </p>
                </div>
                <button type="button" onClick={() => setOption("edit")} style={{ minHeight: "34px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 12px", border: "1px solid var(--template-border)", borderRadius: "9px", background: currentTheme.tileSurface, color: "var(--template-text)", font: "inherit", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>
                  <Pencil size={13} /> Edit menu
                </button>
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 5px 12px 1px", scrollbarWidth: "thin" }}>
                {activeMenu.sections.map((section) => {
                  const categoryViews = section.categories.flatMap((category) => {
                    const groups = section.supportsDiet
                      ? [
                          { type: "Veg", items: activeMenu.itemsByCategory[`${category}-Veg`] ?? [] },
                          { type: "Non-Veg", items: activeMenu.itemsByCategory[`${category}-Non-Veg`] ?? [] },
                        ]
                      : [{ type: "General", items: activeMenu.itemsByCategory[`${category}-General`] ?? [] }];
                    const items = groups.flatMap((group) => group.items);
                    if (!activeMenu.selectedCategories[category] && items.length === 0) return [];
                    return [{ category, groups: groups.filter((group) => group.items.length > 0), itemCount: items.length }];
                  });
                  if (categoryViews.length === 0) return null;

                  return (
                    <section key={section.title} style={{ marginBottom: "18px" }}>
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px", marginBottom: "8px", paddingBottom: "5px", borderBottom: "1px solid var(--template-border)" }}>
                        <h3 style={{ margin: 0, color: "var(--template-text)", fontSize: "11px", letterSpacing: "0.12em" }}>{section.title}</h3>
                        <span style={{ color: "var(--template-muted)", fontSize: "9px" }}>{section.helperText}</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "9px" }}>
                        {categoryViews.map(({ category, groups, itemCount }) => (
                          <article key={category} style={{ minWidth: 0, padding: "12px", border: "1px solid var(--template-border)", borderRadius: "13px", background: currentTheme.tileSurface }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
                              <h4 style={{ margin: 0, color: "var(--template-text)", fontSize: "13px" }}>{category}</h4>
                              <span style={{ color: "var(--template-muted)", fontSize: "9px" }}>{itemCount} item{itemCount === 1 ? "" : "s"}</span>
                            </div>
                            {groups.length === 0 ? (
                              <p style={{ margin: 0, color: "var(--template-muted)", fontSize: "10px" }}>No items added yet.</p>
                            ) : groups.map((group) => (
                              <div key={group.type} style={{ display: "grid", gap: "7px", marginTop: "7px" }}>
                                {group.items.map((item) => (
                                  <div key={item.id} style={{ display: "grid", gridTemplateColumns: item.image ? "minmax(0, 1fr) 72px" : "1fr", gap: "8px", alignItems: "center", paddingTop: "7px", borderTop: "1px solid var(--template-border)" }}>
                                    <div style={{ minWidth: 0 }}>
                                      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "5px" }}>
                                        {item.foodType !== "General" && <FoodTypeIndicator foodType={item.foodType} />}
                                        <strong style={{ color: "var(--template-text)", fontSize: "11px" }}>{item.name}</strong>
                                      </div>
                                      <p style={{ margin: "3px 0", color: "var(--template-muted)", fontSize: "10px", lineHeight: 1.4 }}>{item.description}</p>
                                      <span style={{ color: "var(--template-text)", fontSize: "11px", fontWeight: 800 }}>₹{item.price}</span>
                                    </div>
                                    {item.image && <img src={item.image} alt={item.name} style={{ width: "72px", height: "58px", objectFit: "cover", borderRadius: "8px" }} />}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })}
                {countMenuItems(activeMenu) === 0 && (
                  <div style={{ padding: "24px", border: "1px dashed var(--template-border)", borderRadius: "14px", color: "var(--template-muted)", textAlign: "center", fontSize: "12px" }}>
                    This menu does not have any saved items yet. Choose Edit Existing Menu to add dishes.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ════════ OPTION 1: EDIT MENU ITEMS (Original Menu Builder from Image 1) ════════ */}
          {(option === "edit" || (option === "new-menu" && newMenuStage === "builder")) && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              {/* Category Quick Navigation Bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "6px",
                  flexShrink: 0,
                  marginBottom: "8px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: "5px",
                    overflowX: "auto",
                    scrollbarWidth: "none",
                    paddingBottom: "2px",
                  }}
                >
                  {draft.sections.map((section) => {
                    const isActive = activeCategorySection === section.title;
                    return (
                      <button
                        key={section.title}
                        type="button"
                        onClick={() => scrollToCategorySection(section.title)}
                        style={{
                          flexShrink: 0,
                          padding: "3px 10px",
                          border: isActive
                            ? `1.5px solid ${currentTheme.foreground}`
                            : `1px solid ${currentTheme.border}`,
                          borderRadius: "16px",
                          background: isActive ? currentTheme.foreground : currentTheme.pillBackground,
                          color: isActive ? "#18212b" : currentTheme.foreground,
                          font: "inherit",
                          fontSize: "9px",
                          fontWeight: 800,
                          letterSpacing: "0.08em",
                          textTransform: "uppercase",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {section.title}
                      </button>
                    );
                  })}
                </div>

                {/* Add Category Button */}
                <button
                  type="button"
                  onClick={() => setShowAddCategoryModal(true)}
                  style={{
                    flexShrink: 0,
                    padding: "3px 9px",
                    borderRadius: "16px",
                    border: `1px dashed ${currentTheme.border}`,
                    background: currentTheme.pillBackground,
                    color: currentTheme.foreground,
                    fontSize: "9px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "3px",
                    fontFamily: "inherit",
                  }}
                >
                  <Plus size={11} />
                  Add Category
                </button>
              </div>

              {/* Scrollable Category Grid with GlassCards */}
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  paddingRight: "6px",
                  scrollbarWidth: "thin",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "18px", paddingBottom: "12px" }}>
                  {draft.sections.map((section) => (
                    <section
                      key={section.title}
                      ref={(el) => {
                        categorySectionRefs.current[section.title] = el;
                      }}
                    >
                      {/* Section Heading */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "baseline",
                          justifyContent: "space-between",
                          gap: "10px",
                          marginBottom: "8px",
                          paddingBottom: "5px",
                          borderBottom: "1px solid var(--template-border)",
                        }}
                      >
                        <h2
                          style={{
                            margin: 0,
                            color: "var(--template-text)",
                            fontSize: "12px",
                            fontWeight: 800,
                            letterSpacing: "0.14em",
                          }}
                        >
                          {section.title}
                        </h2>
                        <span style={{ fontSize: "9px", color: "var(--template-muted)" }}>
                          {section.helperText}
                        </span>
                      </div>

                      {/* 2-Column Grid of Categories using GlassCard */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {section.categories.map((category) => {
                          const isCategorySelected = Boolean(draft.selectedCategories[category]);
                          const configuredItems = section.supportsDiet
                            ? [
                                ...(draft.itemsByCategory[`${category}-Veg`] ?? []),
                                ...(draft.itemsByCategory[`${category}-Non-Veg`] ?? []),
                              ]
                            : draft.itemsByCategory[`${category}-General`] ?? [];

                          const dietSelection = draft.selectedDietByCategory[category] ?? {
                            veg: false,
                            nonVeg: false,
                          };

                          return (
                            <div
                              key={category}
                              onMouseEnter={() => setHoveredCategory(category)}
                              onMouseLeave={() => setHoveredCategory(null)}
                              onClick={() => {
                                if (!section.supportsDiet) {
                                  setConfigurationTarget({ categoryName: category, foodType: "General" });
                                } else {
                                  const defaultDiet = dietSelection.veg ? "Veg" : dietSelection.nonVeg ? "Non-Veg" : "Veg";
                                  setConfigurationTarget({ categoryName: category, foodType: defaultDiet });
                                }
                              }}
                              style={{
                                minHeight: "98px",
                                padding: "14px 18px",
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "space-between",
                                border: isCategorySelected
                                  ? "2px solid #10b981"
                                  : hoveredCategory === category
                                  ? "1.5px solid #94a3b8"
                                  : "1px solid rgba(0, 0, 0, 0.10)",
                                borderRadius: "14px",
                                background: "#ffffff",
                                backdropFilter: "blur(14px)",
                                WebkitBackdropFilter: "blur(14px)",
                                boxShadow: isCategorySelected
                                  ? "0 6px 20px rgba(16, 185, 129, 0.22), 0 2px 6px rgba(0, 0, 0, 0.08)"
                                  : hoveredCategory === category
                                  ? "0 8px 24px rgba(0, 0, 0, 0.16)"
                                  : "0 4px 14px rgba(0, 0, 0, 0.10)",
                                cursor: "pointer",
                                position: "relative",
                                transition: "all 0.18s ease",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                                <span
                                  style={{
                                    color: "#0f172a",
                                    fontSize: "17px",
                                    fontWeight: 900,
                                    letterSpacing: "-0.01em",
                                  }}
                                >
                                  {category}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Remove category ${category}`}
                                  onClick={(e) => removeCategory(category, e)}
                                  title="Remove category"
                                  style={{
                                    background: "transparent",
                                    border: 0,
                                    color: "rgba(15, 23, 42, 0.40)",
                                    cursor: "pointer",
                                    padding: "3px",
                                    borderRadius: "5px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    transition: "color 0.15s ease, background 0.15s ease",
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.color = "#ef4444";
                                    e.currentTarget.style.background = "rgba(239, 68, 68, 0.12)";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.color = "rgba(15, 23, 42, 0.40)";
                                    e.currentTarget.style.background = "transparent";
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                              {section.supportsDiet ? (
                                <div style={{ display: "flex", gap: "6px" }}>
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
                                        updateDraft((current) => {
                                          const existing = current.selectedDietByCategory[category] ?? { veg: false, nonVeg: false };
                                          return {
                                            ...current,
                                            selectedCategories: { ...current.selectedCategories, [category]: true },
                                            selectedDietByCategory: {
                                              ...current.selectedDietByCategory,
                                              [category]: {
                                                ...existing,
                                                [diet.key]: !existing[diet.key],
                                              },
                                            },
                                          };
                                        });
                                        setConfigurationTarget({ categoryName: category, foodType: diet.label });
                                      }}
                                      style={{
                                        padding: "3px 7px",
                                        border: dietSelection[diet.key]
                                          ? (diet.label === "Veg" ? "1.5px solid #10b981" : "1.5px solid #ef4444")
                                          : "1px solid rgba(0, 0, 0, 0.14)",
                                        borderRadius: "6px",
                                        background: dietSelection[diet.key]
                                          ? (diet.label === "Veg" ? "rgba(16, 185, 129, 0.12)" : "rgba(239, 68, 68, 0.12)")
                                          : "rgba(0, 0, 0, 0.04)",
                                        color: "#0f172a",
                                        font: "inherit",
                                        fontSize: "9.5px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        transition: "all 0.15s ease",
                                      }}
                                    >
                                      <FoodTypeIndicator foodType={diet.label} selected={dietSelection[diet.key]} />
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <span style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 600 }}>
                                  {section.helperText}
                                </span>
                              )}

                              {configuredItems.length > 0 && (
                                <span style={{ color: "#059669", fontSize: "10px", fontWeight: 800 }}>
                                  ✓ Configured ({configuredItems.length})
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
              {option === "new-menu" && (
                <div style={{ flexShrink: 0, display: "flex", justifyContent: "space-between", gap: "8px", paddingTop: "8px" }}>
                  <button type="button" onClick={() => setNewMenuStage("template")} style={{ minHeight: "34px", padding: "0 13px", border: "1px solid var(--template-border)", borderRadius: "9px", background: "transparent", color: "var(--template-text)", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Back to templates</button>
                  <button type="button" onClick={() => { if (validateNewMenu()) setNewMenuStage("review"); }} style={{ minHeight: "34px", padding: "0 13px", border: 0, borderRadius: "9px", background: "#28704b", color: "#fff", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Review Menu</button>
                </div>
              )}
            </div>
          )}

          {/* ════════ OPTION 2: CHANGE TEMPLATE ════════ */}
          {(option === "change-template" || (option === "new-menu" && newMenuStage === "template")) && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", paddingRight: "4px" }}>
              {/* Header with Title and Carousel Prev / Next Controls */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px", flexShrink: 0 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 800, color: "var(--template-text)", letterSpacing: "-0.01em" }}>
                    {option === "new-menu" ? "Choose a template design" : "Choose a template design"}
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: "10px", color: "var(--template-muted)" }}>
                    {option === "new-menu"
                      ? "Select the design for your new menu."
                      : `Select an appearance for ${activeMenu.name}. All ${countMenuItems(draft)} menu items will be kept.`}
                  </p>
                </div>

                {/* Carousel Prev / Next Controls matching carousel-08 */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => carouselApi?.scrollPrev()}
                    disabled={!canScrollPrev}
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "50%",
                      background: currentTheme.tileSurface,
                      border: `1px solid ${currentTheme.border}`,
                      color: currentTheme.foreground,
                      cursor: canScrollPrev ? "pointer" : "not-allowed",
                      opacity: canScrollPrev ? 1 : 0.4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <ArrowLeft size={14} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => carouselApi?.scrollNext()}
                    disabled={!canScrollNext}
                    style={{
                      width: "30px",
                      height: "30px",
                      borderRadius: "50%",
                      background: currentTheme.tileSurface,
                      border: `1px solid ${currentTheme.border}`,
                      color: currentTheme.foreground,
                      cursor: canScrollNext ? "pointer" : "not-allowed",
                      opacity: canScrollNext ? 1 : 0.4,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <ArrowRight size={14} />
                  </Button>
                </div>
              </div>

              {/* Horizontal Apple Card Carousel Strip */}
              <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center" }}>
                <Carousel
                  setApi={setCarouselApi}
                  opts={{ align: "start", dragFree: true, loop: true }}
                  className="w-full"
                >
                  <CarouselContent className="-ml-3 py-1">
                    {allTemplates.map((template) => {
                      const isCurrent = (draft.templateId === template.id || draft.templateId === template.baseTemplate);
                      const isSelected = pendingTemplate?.id === template.id || (!pendingTemplate && isCurrent);

                      return (
                        <CarouselItem key={template.id} className="pl-3 basis-auto">
                          <div
                            onClick={() => setPendingTemplate(template)}
                            className="group relative overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-300"
                            style={{
                              width: "min(195px, 26vh)",
                              height: "min(265px, 36vh)",
                              borderRadius: "18px",
                              border: isSelected
                                ? "2.5px solid #10b981"
                                : "1.5px solid rgba(255, 255, 255, 0.16)",
                              background: isSelected
                                ? "rgba(16, 185, 129, 0.14)"
                                : "rgba(255, 255, 255, 0.06)",
                              boxShadow: isSelected
                                ? "0 0 24px rgba(16, 185, 129, 0.4), 0 8px 20px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.2)"
                                : "0 6px 18px rgba(0, 0, 0, 0.35)",
                              transform: isSelected ? "translateY(-3px)" : "none",
                              padding: "12px 14px",
                            }}
                          >
                            {/* Background Full Template Image Poster */}
                            <img
                              src={TEMPLATE_PREVIEWS[template.baseTemplate]}
                              alt={template.name}
                              className="absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-500 group-hover:scale-105"
                            />

                            {/* Gradient Vignette for Text & Button Readability */}
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  "linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.05) 45%, rgba(0, 0, 0, 0.8) 100%)",
                              }}
                            />

                            {/* Top Row: Active or Selected Badge */}
                            <div className="relative z-10 flex items-center justify-between">
                              {isCurrent ? (
                                <span
                                  style={{
                                    background: "#10b981",
                                    color: "#ffffff",
                                    fontSize: "8.5px",
                                    fontWeight: 800,
                                    padding: "2.5px 8px",
                                    borderRadius: "12px",
                                    letterSpacing: "0.04em",
                                    boxShadow: "0 2px 6px rgba(16, 185, 129, 0.5)",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "3px",
                                  }}
                                >
                                  <Check size={10} strokeWidth={3} />
                                  Active
                                </span>
                              ) : isSelected ? (
                                <span
                                  style={{
                                    background: "rgba(16, 185, 129, 0.25)",
                                    border: "1px solid #10b981",
                                    color: "#10b981",
                                    fontSize: "8.5px",
                                    fontWeight: 800,
                                    padding: "2.5px 8px",
                                    borderRadius: "12px",
                                    letterSpacing: "0.04em",
                                    backdropFilter: "blur(6px)",
                                  }}
                                >
                                  Selected
                                </span>
                              ) : <span />}
                            </div>

                            {/* Bottom Row: Template Name & Action Button */}
                            <div className="relative z-10 flex items-end justify-between">
                              <div>
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: "15px",
                                    fontWeight: 800,
                                    color: "#ffffff",
                                    letterSpacing: "-0.01em",
                                    lineHeight: 1.1,
                                    textShadow: "0 2px 6px rgba(0, 0, 0, 0.8)",
                                  }}
                                >
                                  {template.name}
                                </p>
                                <p
                                  style={{
                                    margin: "3px 0 0",
                                    fontSize: "9px",
                                    fontWeight: 600,
                                    color: "rgba(255, 255, 255, 0.75)",
                                    textShadow: "0 1px 3px rgba(0, 0, 0, 0.8)",
                                  }}
                                >
                                  {template.baseTemplate.replace("template", "Style ")}
                                </p>
                              </div>

                              {/* Circular Action Button matching carousel-08.tsx */}
                              <button
                                type="button"
                                aria-label={`Select template ${template.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPendingTemplate(template);
                                }}
                                title={isCurrent ? "Active template" : `Apply ${template.name}`}
                                style={{
                                  width: "32px",
                                  height: "32px",
                                  borderRadius: "50%",
                                  border: 0,
                                  background: isSelected ? "#10b981" : "#ffffff",
                                  color: isSelected ? "#ffffff" : "#000000",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  boxShadow: "0 4px 10px rgba(0, 0, 0, 0.35)",
                                  transition: "all 0.25s ease",
                                }}
                                className="group-hover:scale-110"
                              >
                                {isCurrent || isSelected ? (
                                  <Check size={16} strokeWidth={2.8} />
                                ) : (
                                  <ArrowUpRight size={16} strokeWidth={2.4} className="transition-transform duration-300 group-hover:rotate-45" />
                                )}
                              </button>
                            </div>
                          </div>
                        </CarouselItem>
                      );
                    })}
                  </CarouselContent>
                </Carousel>
              </div>

              {/* Bottom Apply Dock Bar */}
              {option === "new-menu" ? (
                <div style={{ flexShrink: 0, display: "flex", justifyContent: "space-between", gap: "8px", paddingTop: "8px" }}>
                  <button type="button" onClick={cancelNewMenu} style={{ minHeight: "34px", padding: "0 13px", border: "1px solid var(--template-border)", borderRadius: "9px", background: "transparent", color: "var(--template-text)", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Cancel</button>
                  <button type="button" onClick={continueWithSelectedTemplate} style={{ minHeight: "34px", padding: "0 13px", border: 0, borderRadius: "9px", background: "#10b981", color: "#fff", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Continue</button>
                </div>
              ) : pendingTemplate && pendingTemplate.id !== draft.templateId && (
                <div
                  style={{
                    padding: "8px 14px",
                    borderRadius: "12px",
                    border: "1px solid rgba(16, 185, 129, 0.35)",
                    background: "rgba(16, 185, 129, 0.12)",
                    backdropFilter: "blur(12px)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "8px",
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: "11px", color: "var(--template-text)", fontWeight: 700 }}>
                    Apply template <strong>"{pendingTemplate.name}"</strong>? Your existing menu items will be preserved.
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => setPendingTemplate(null)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "8px",
                        border: "1px solid rgba(255, 255, 255, 0.2)",
                        background: "transparent",
                        color: "var(--template-text)",
                        fontSize: "10px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={applyTemplate}
                      style={{
                        padding: "5px 14px",
                        borderRadius: "8px",
                        border: 0,
                        background: "#10b981",
                        color: "#ffffff",
                        fontSize: "10.5px",
                        fontWeight: 800,
                        cursor: "pointer",
                        boxShadow: "0 2px 8px rgba(16, 185, 129, 0.4)",
                      }}
                    >
                      Apply Template
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {option === "new-menu" && newMenuStage === "review" && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", paddingBottom: "8px" }}>
                <div>
                  <p style={{ margin: 0, color: "var(--template-muted)", fontSize: "10px" }}>{draft.name} · {countMenuItems(draft)} items</p>
                  <h2 style={{ margin: "3px 0 0", color: "var(--template-text)", fontSize: "15px" }}>
                    Template: {allTemplates.find((template) => template.id === draft.templateId)?.name ?? draft.templateId}
                  </h2>
                </div>
              </div>
              <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "0 4px 8px 0", scrollbarWidth: "thin" }}>
                {draft.sections.map((section) => {
                  const categories = section.categories.map((category) => ({
                    category,
                    groups: (section.supportsDiet
                      ? [
                          { type: "Veg", items: draft.itemsByCategory[`${category}-Veg`] ?? [] },
                          { type: "Non-Veg", items: draft.itemsByCategory[`${category}-Non-Veg`] ?? [] },
                        ]
                      : [{ type: "General", items: draft.itemsByCategory[`${category}-General`] ?? [] }]
                    ).filter((group) => group.items.length > 0),
                  })).filter(({ groups }) => groups.length > 0);
                  if (categories.length === 0) return null;
                  return (
                    <section key={section.title} style={{ marginBottom: "14px" }}>
                      <h3 style={{ margin: "0 0 7px", paddingBottom: "5px", borderBottom: "1px solid var(--template-border)", color: "var(--template-text)", fontSize: "11px", letterSpacing: "0.12em" }}>{section.title}</h3>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "8px" }}>
                        {categories.map(({ category, groups }) => (
                          <article key={category} style={{ padding: "10px", border: "1px solid var(--template-border)", borderRadius: "12px", background: currentTheme.tileSurface }}>
                            <h4 style={{ margin: "0 0 6px", color: "var(--template-text)", fontSize: "12px" }}>{category}</h4>
                            {groups.map((group) => (
                              <div key={group.type} style={{ marginTop: "6px" }}>
                                {group.type !== "General" && <strong style={{ color: "var(--template-muted)", fontSize: "9px" }}>{group.type}</strong>}
                                {group.items.map((item) => (
                                  <div key={item.id} style={{ display: "grid", gridTemplateColumns: item.image ? "minmax(0, 1fr) 56px" : "1fr", gap: "7px", alignItems: "center", paddingTop: "6px", borderTop: "1px solid var(--template-border)" }}>
                                    <div style={{ minWidth: 0 }}>
                                      <strong style={{ color: "var(--template-text)", fontSize: "10px" }}>{item.name}</strong>
                                      <p style={{ margin: "2px 0", color: "var(--template-muted)", fontSize: "9px", lineHeight: 1.35 }}>{item.description}</p>
                                      <span style={{ color: "var(--template-text)", fontSize: "10px", fontWeight: 800 }}>₹{item.price}</span>
                                    </div>
                                    {item.image && <img src={item.image} alt={item.name} style={{ width: "56px", height: "48px", objectFit: "cover", borderRadius: "7px" }} />}
                                  </div>
                                ))}
                              </div>
                            ))}
                          </article>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
              <div style={{ flexShrink: 0, display: "flex", justifyContent: "space-between", gap: "8px", paddingTop: "8px" }}>
                <button type="button" onClick={() => setNewMenuStage("builder")} style={{ minHeight: "36px", padding: "0 14px", border: "1px solid var(--template-border)", borderRadius: "9px", background: "transparent", color: "var(--template-text)", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Edit Menu</button>
                <button type="button" onClick={() => { if (validateNewMenu()) setNewMenuStage("preview"); }} style={{ minHeight: "36px", padding: "0 14px", border: 0, borderRadius: "9px", background: "#28704b", color: "#fff", font: "inherit", fontSize: "10px", fontWeight: 800, cursor: "pointer" }}>Confirm Menu</button>
              </div>
            </div>
          )}

          {option === "new-menu" && newMenuStage === "preview" && (
            <MenuPreview
              sections={draft.sections}
              itemsByCategory={draft.itemsByCategory}
              restaurantName={defaultMenu.name.replace(/\s+menu$/i, "")}
              tagline="Final preview of your newly created menu"
              templateName={allTemplates.find((template) => template.id === draft.templateId)?.name ?? draft.templateId}
              actionLabel="CREATE MENU"
              showEditAction={false}
              sent={false}
              isDark={menuIsDark}
              onDashboard={() => undefined}
              onEdit={() => setNewMenuStage("builder")}
              onSend={saveCreatedMenu}
              style={{ position: "relative", inset: "auto", flex: 1, minHeight: 0, borderRadius: "14px", padding: "18px 22px", zIndex: 1 }}
            />
          )}

          {option === "new-menu" && newMenuStage === "success" && (
            <div style={{ flex: 1, minHeight: 0, display: "grid", placeItems: "center", overflowY: "auto", padding: "12px" }}>
              <RestaurantSuccess
                isDark={menuIsDark}
                title="Menu Created Successfully!"
                message="Your new menu is saved and available in Menu management."
                onContinue={() => {
                  setDraft(cloneMenu(activeMenu));
                  setNewMenuStage("template");
                  setNotification("");
                  setOption("landing");
                }}
              />
            </div>
          )}

          {/* ════════ OPTION 4: CREATE NEW TEMPLATE ════════ */}
          {option === "new-template" && (
            <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <form
                onSubmit={createTemplate}
                style={{
                  width: "100%",
                  maxWidth: "420px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  padding: "24px 28px",
                  borderRadius: "20px",
                  border: `1px solid ${currentTheme.border}`,
                  background: currentTheme.panel,
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800, color: "var(--template-text)" }}>
                    Create a new template
                  </h3>
                  <p style={{ margin: "4px 0 0", fontSize: "10px", color: "var(--template-muted)" }}>
                    Save a custom reusable template design based on an existing layout.
                  </p>
                </div>

                <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700, color: "var(--template-text)" }}>
                  <span>Template Name *</span>
                  <input
                    value={newTemplateName}
                    onChange={(e) => setNewTemplateName(e.target.value)}
                    placeholder="e.g. Luxury Gold, Festive Red"
                    required
                    style={{
                      minHeight: "36px",
                      padding: "0 12px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "#ffffff",
                      color: "#111827",
                      fontSize: "12px",
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700, color: "var(--template-text)" }}>
                  <span>Base Layout</span>
                  <select
                    value={newTemplateBase}
                    onChange={(e) => setNewTemplateBase(e.target.value as TemplateId)}
                    style={{
                      minHeight: "36px",
                      padding: "0 10px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "#ffffff",
                      color: "#111827",
                      fontSize: "12px",
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  >
                    {BUILT_IN_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.baseTemplate} style={{ background: "#111827", color: "#fff" }}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "6px" }}>
                  <button
                    type="button"
                    onClick={() => selectOption("edit")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "transparent",
                      color: "var(--template-text)",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "6px 16px",
                      borderRadius: "10px",
                      border: 0,
                      background: "#28704b",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                      boxShadow: "0 2px 8px rgba(40, 112, 75, 0.35)",
                    }}
                  >
                    Save Template
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ════════ MenuItemConfigurator Overlay (Reusing Actual Component from Initialization) ════════ */}
          {configurationTarget && (
            <MenuItemConfigurator
              key={`${configurationTarget.categoryName}-${configurationTarget.foodType}`}
              categoryName={configurationTarget.categoryName}
              foodType={configurationTarget.foodType}
              items={
                draft.itemsByCategory[`${configurationTarget.categoryName}-${configurationTarget.foodType}`] ?? []
              }
              existingItems={[
                ...(draft.itemsByCategory[`${configurationTarget.categoryName}-Veg`] ?? []),
                ...(draft.itemsByCategory[`${configurationTarget.categoryName}-Non-Veg`] ?? []),
                ...(draft.itemsByCategory[`${configurationTarget.categoryName}-General`] ?? []),
              ]}
              onItemsChange={(items) => {
                updateDraft((current) => ({
                  ...current,
                  itemsByCategory: {
                    ...current.itemsByCategory,
                    [`${configurationTarget.categoryName}-${configurationTarget.foodType}`]: items,
                  },
                }));
              }}
              onClose={() => setConfigurationTarget(null)}
              isDark={menuIsDark}
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: "20px",
                padding: "18px 24px",
                zIndex: 40,
              }}
              onConfirm={() => {
                const { categoryName, foodType } = configurationTarget;
                updateDraft((current) => {
                  const selectedCategories = { ...current.selectedCategories, [categoryName]: true };
                  let selectedDietByCategory = { ...current.selectedDietByCategory };
                  if (foodType === "Veg" || foodType === "Non-Veg") {
                    const dietKey = foodType === "Veg" ? "veg" : "nonVeg";
                    selectedDietByCategory = {
                      ...selectedDietByCategory,
                      [categoryName]: {
                        ...(selectedDietByCategory[categoryName] ?? { veg: false, nonVeg: false }),
                        [dietKey]: true,
                      },
                    };
                  }
                  return {
                    ...current,
                    selectedCategories,
                    selectedDietByCategory,
                  };
                });
                setConfigurationTarget(null);
                setNotification(`Updated items for "${categoryName}".`);
              }}
            />
          )}

          {/* ════════ Add Category Modal ════════ */}
          {showAddCategoryModal && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 50,
                background: "rgba(0, 0, 0, 0.65)",
                backdropFilter: "blur(6px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "20px",
              }}
              onClick={() => setShowAddCategoryModal(false)}
            >
              <form
                onSubmit={handleAddCategorySubmit}
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: "100%",
                  maxWidth: "380px",
                  borderRadius: "20px",
                  border: "1px solid rgba(255, 255, 255, 0.4)",
                  background: menuIsDark ? "rgba(10, 25, 33, 0.95)" : "rgba(255, 255, 255, 0.95)",
                  padding: "22px 26px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5)",
                  color: menuIsDark ? "#ffffff" : "#111820",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 800 }}>Add new category</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryModal(false)}
                    style={{ background: "transparent", border: 0, color: "var(--template-muted)", cursor: "pointer" }}
                  >
                    <X size={16} />
                  </button>
                </div>

                <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
                  <span>Category Name</span>
                  <input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="e.g. Seafood, Mocktails, Desserts"
                    autoFocus
                    required
                    style={{
                      minHeight: "36px",
                      padding: "0 12px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "#ffffff",
                      color: "#111827",
                      fontSize: "12px",
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  />
                </label>

                <label style={{ display: "grid", gap: "5px", fontSize: "11px", fontWeight: 700 }}>
                  <span>Assign to Section</span>
                  <select
                    value={newCategorySection}
                    onChange={(e) => setNewCategorySection(e.target.value)}
                    style={{
                      minHeight: "36px",
                      padding: "0 10px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "#ffffff",
                      color: "#111827",
                      fontSize: "12px",
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  >
                    {draft.sections.map((s) => (
                      <option key={s.title} value={s.title} style={{ background: "#111827", color: "#fff" }}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "4px" }}>
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryModal(false)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "10px",
                      border: "1px solid var(--template-border)",
                      background: "transparent",
                      color: "inherit",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "6px 16px",
                      borderRadius: "10px",
                      border: 0,
                      background: "#28704b",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Add Category
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ════════ MenuPreview (Reusing Actual Component from Initialization) ════════ */}
          {showPreviewModal && (
            <MenuPreview
              sections={draft.sections}
              itemsByCategory={draft.itemsByCategory}
              restaurantName={draft.name}
              tagline="How your menu will appear on the robot"
              sent={false}
              isDark={menuIsDark}
              onDashboard={() => setShowPreviewModal(false)}
              onEdit={() => setShowPreviewModal(false)}
              onSend={() => {
                saveMenu();
                setShowPreviewModal(false);
              }}
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 60,
                borderRadius: "20px",
                padding: "24px 30px",
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
