export type MenuItem = {
  name: string;
  description: string;
  price: string;
};

export type Menu = Record<string, MenuItem[]>;

/** Fallback menu, used when the database is not configured or is unreachable. Also the source for `prisma/seed.ts`. */
export const FALLBACK_MENU: Menu = {
  Espresso: [
    { name: "Espresso", description: "Double shot, house blend", price: "2.20" },
    { name: "Flat White", description: "Ristretto, velvet milk", price: "3.40" },
    { name: "Cappuccino", description: "Classic thirds", price: "3.60" },
    { name: "Latte", description: "Mellow and tall", price: "3.80" },
    { name: "Mocha", description: "Dark chocolate", price: "4.10" },
  ],
  Brewed: [
    { name: "Filter of the Day", description: "Rotating single origin", price: "3.00" },
    { name: "Cold Brew", description: "18-hour steep", price: "3.80" },
    { name: "Matcha Latte", description: "Ceremonial grade", price: "4.30" },
    { name: "London Fog", description: "Earl Grey and vanilla", price: "4.20" },
  ],
  Bakery: [
    { name: "Butter Croissant", description: "Laminated overnight", price: "2.80" },
    { name: "Almond Croissant", description: "Twice baked", price: "3.40" },
    { name: "Cinnamon Roll", description: "Brown butter glaze", price: "3.60" },
    { name: "Banana Bread", description: "Toasted, salted butter", price: "3.20" },
  ],
  Brunch: [
    { name: "Eggs on Sourdough", description: "Hollandaise, greens", price: "9.50" },
    { name: "Banana Waffle", description: "Granola, honey", price: "8.50" },
    { name: "Fruit Board", description: "Seasonal, skewered", price: "7.80" },
  ],
};

/** Order tabs appear in when the menu comes from the database. */
export const CATEGORY_ORDER = ["Espresso", "Brewed", "Bakery", "Brunch"];
