import { Menu } from "./models/Menu.js";

export const DEFAULT_SECTIONS = [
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
      "Indian Breads",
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

export function buildInitialMenuDoc(ownerEmail, restaurantName) {
  return {
    ownerEmail,
    menuId: "main-menu",
    name: restaurantName ? `${restaurantName} Menu` : "Main Menu",
    templateId: "template1",
    isActive: true,
    sections: DEFAULT_SECTIONS,
    selectedCategories: {},
    selectedDietByCategory: {},
    itemsByCategory: {},
    customTemplates: [],
  };
}

export async function seedOwnerDataIfEmpty(ownerEmail, restaurantName) {
  const existingMenus = await Menu.countDocuments({ ownerEmail });
  if (existingMenus === 0) {
    await Menu.create(buildInitialMenuDoc(ownerEmail, restaurantName));
  }
}
