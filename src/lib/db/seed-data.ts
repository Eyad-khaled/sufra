import type { ArtSpec, BurgerArtSpec, DrinkArtSpec, FriesArtSpec } from "@/lib/art/types";
import type { ItemTag } from "@/lib/menu/types";
import { PRESETS, type Theme } from "@/lib/theme";

/* Seed content is fictional sample data. Prices are in whole pounds here and
   converted to piasters on insert. */

export type SeedGroup = {
  key: string;
  en: string;
  ar: string;
  min: number;
  max: number;
  options: [en: string, ar: string, price: number][];
};

export type SeedItem = {
  cat: string;
  en: string;
  ar: string;
  descEn: string;
  descAr: string;
  price: number;
  tags?: ItemTag[];
  groups?: string[];
  art?: ArtSpec;
  tint?: string;
  /** Relative weight used when generating demo order history */
  pop?: number;
  /** Set by scripts/gen-demo-sql.ts from public/demo/<name>.webp */
  photo?: string;
};

export type SeedRestaurant = {
  slug: string;
  nameEn: string;
  nameAr: string;
  taglineEn: string;
  taglineAr: string;
  theme: Theme;
  defaultLocale: "en" | "ar";
  categories: { key: string; en: string; ar: string }[];
  groups: SeedGroup[];
  items: SeedItem[];
  tables: { label: string; zone: string; seats: number }[];
};

const theme = (key: string): Theme => PRESETS.find((preset) => preset.key === key)!.theme;

/* ------------------------------- OOZE ---------------------------------- */

const C = { mustard: "#ffc21a", ketchup: "#e3261b", char: "#2b1407", paper: "#fff8e7", pickle: "#6b9a2e", orange: "#f28c28" };
const CHEDDAR = "#ffb703";
const SWISS = "#f5e6b8";
const PEPPER_JACK = "#fde7a0";

const ooze: BurgerArtSpec = { kind: "burger", bun: "sesame", patties: ["beef", "beef"], cheese: CHEDDAR, sauce: "#f28c28", toppings: ["onion", "pickles"] };
const crinkle: FriesArtSpec = { kind: "fries", style: "crinkle", carton: C.ketchup };
const cola: DrinkArtSpec = { kind: "drink", style: "cup", liquid: "#3a1a0c", accent: C.ketchup };

const BURGER = ["burger-extras", "burger-hold"];
const CHICKEN = ["chicken-heat", "burger-extras", "burger-hold"];

export const OOZE: SeedRestaurant = {
  slug: "ooze",
  nameEn: "OOZE Smash Burgers",
  nameAr: "أووز سماش برجر",
  taglineEn: "Smashed thin, stacked high. Zamalek.",
  taglineAr: "مفرود رفيع، متكدّس عالي. الزمالك.",
  theme: theme("smash"),
  defaultLocale: "en",
  categories: [
    { key: "burgers", en: "Burgers", ar: "برجر" },
    { key: "chicken", en: "Chicken", ar: "فراخ" },
    { key: "fries", en: "Fries", ar: "بطاطس" },
    { key: "sides", en: "Sides", ar: "جانبي" },
    { key: "drinks", en: "Drinks", ar: "مشروبات" },
    { key: "desserts", en: "Desserts", ar: "حلويات" },
    { key: "combos", en: "Combos", ar: "كومبو" },
  ],
  groups: [
    {
      key: "burger-extras", en: "Load it up", ar: "زوّدها", min: 0, max: 4,
      options: [["Extra smashed patty", "قطعة لحم زيادة", 80], ["Extra cheddar", "شيدر زيادة", 30], ["Beef bacon", "بيكون بقري", 45], ["Fried egg", "بيضة مقلية", 30], ["Pickled jalapeños", "هالابينو مخلل", 20]],
    },
    {
      key: "burger-hold", en: "Hold something", ar: "شيل حاجة", min: 0, max: 3,
      options: [["No pickles", "من غير مخلل", 0], ["No onion", "من غير بصل", 0], ["No sauce", "من غير صوص", 0], ["Lettuce wrap, no bun", "ملفوف خس من غير عيش", 0]],
    },
    {
      key: "chicken-heat", en: "Heat", ar: "درجة الحرارة", min: 1, max: 1,
      options: [["Mild", "خفيف", 0], ["Medium", "متوسط", 0], ["Hot", "حار", 0], ["Cairo hot", "حرّاق قاهري", 0]],
    },
    {
      key: "fries-size", en: "Size", ar: "الحجم", min: 1, max: 1,
      options: [["Regular", "عادي", 0], ["Large", "كبير", 30]],
    },
    {
      key: "dips", en: "Dips", ar: "صوصات", min: 0, max: 3,
      options: [["Ooze sauce", "صوص أووز", 15], ["Garlic toum", "ثومية", 15], ["Chipotle mayo", "مايونيز شيبوتلي", 15], ["Honey mustard", "عسل وماسترد", 15]],
    },
    {
      key: "drink-size", en: "Size", ar: "الحجم", min: 1, max: 1,
      options: [["Regular, 400 ml", "عادي، ٤٠٠ مل", 0], ["Large, 600 ml", "كبير، ٦٠٠ مل", 15]],
    },
    {
      key: "ice", en: "Ice", ar: "التلج", min: 1, max: 1,
      options: [["Regular ice", "تلج عادي", 0], ["Light ice", "تلج خفيف", 0], ["No ice", "من غير تلج", 0]],
    },
    {
      key: "shake-toppings", en: "On top", ar: "على الوش", min: 0, max: 3,
      options: [["Whipped cream", "كريمة", 10], ["Lotus crumble", "لوتس مفتت", 15], ["Fudge drizzle", "صوص فادج", 15]],
    },
    {
      key: "combo-fries", en: "Fries", ar: "البطاطس", min: 1, max: 1,
      options: [["Crinkle fries", "بطاطس مموجة", 0], ["Cheese ooze fries", "بطاطس بالجبنة", 35], ["Sweet potato fries", "بطاطا حلوة", 25]],
    },
    {
      key: "combo-drink", en: "Drink", ar: "المشروب", min: 1, max: 1,
      options: [["Cola", "كولا", 0], ["Hibiscus cooler", "كركديه ساقع", 0], ["Mint lemonade", "ليمون بالنعناع", 10], ["Vanilla shake", "ميلك شيك فانيليا", 50]],
    },
  ],
  items: [
    { cat: "burgers", en: "The Ooze", ar: "ذا أووز", descEn: "Two patties, double cheddar, house sauce, pickles, onion.", descAr: "قطعتين لحم، شيدر دبل، صوص البيت، مخلل وبصل.", price: 285, tags: ["bestseller"], groups: BURGER, art: ooze, tint: C.mustard, pop: 10 },
    { cat: "burgers", en: "Single Ooze", ar: "أووز سينجل", descEn: "The Ooze with one patty, for a lighter lunch.", descAr: "نفس الأووز بقطعة واحدة، لغدا أخف.", price: 195, groups: BURGER, art: { ...ooze, patties: ["beef"] }, tint: C.paper, pop: 4 },
    { cat: "burgers", en: "Triple Threat", ar: "تريبل ثريت", descEn: "Three patties, three cheddars, and a structural engineering problem.", descAr: "تلات قطع لحم وتلات شرايح شيدر. محتاج خطة.", price: 365, groups: BURGER, art: { ...ooze, patties: ["beef", "beef", "beef"], toppings: ["pickles"] }, tint: C.char, pop: 5 },
    { cat: "burgers", en: "Hot Honey Smash", ar: "هوت هني سماش", descEn: "Pepper jack, jalapeños and chilli honey dripped over the crust.", descAr: "بيبر جاك، هالابينو وعسل بالشطة على القشرة.", price: 310, tags: ["bestseller", "spicy"], groups: BURGER, art: { kind: "burger", bun: "brioche", patties: ["beef", "beef"], cheese: PEPPER_JACK, sauce: "#ff5a1f", toppings: ["jalapeno"] }, tint: C.ketchup, pop: 8 },
    { cat: "burgers", en: "Mushroom Swiss", ar: "مشروم سويس", descEn: "Smash patties, swiss, mushrooms in butter and thyme.", descAr: "لحم سماش، جبنة سويسري ومشروم بالزبدة والزعتر.", price: 330, groups: BURGER, art: { kind: "burger", bun: "brioche", patties: ["beef", "beef"], cheese: SWISS, sauce: "#8a5a33", toppings: ["mushrooms"] }, tint: C.paper, pop: 4 },
    { cat: "burgers", en: "Green Smash", ar: "جرين سماش", descEn: "Falafel smash patty, tahini, rocca, pickled turnip.", descAr: "طعمية سماش، طحينة، جرجير ولفت مخلل.", price: 240, tags: ["vegan"], groups: ["burger-hold"], art: { kind: "burger", bun: "sesame", patties: ["falafel"], cheese: null, sauce: "#e7d3a8", toppings: ["lettuce", "tomato"] }, tint: C.pickle, pop: 3 },
    { cat: "burgers", en: "Truffle Smash", ar: "ترافل سماش", descEn: "Truffle mayo, swiss and caramelised onion on a charcoal bun.", descAr: "مايونيز ترافل، سويسري وبصل مكرمل في عيش فحم.", price: 395, tags: ["new"], groups: BURGER, art: { kind: "burger", bun: "charcoal", patties: ["beef", "beef"], cheese: SWISS, sauce: "#d8c7a0", toppings: ["onion"] }, tint: C.char, pop: 3 },
    { cat: "burgers", en: "Shawarma Smash", ar: "شاورما سماش", descEn: "Seven-spice patties, toum, pickles, and fries inside the bun.", descAr: "لحم بالسبع بهارات، ثومية، مخلل وبطاطس جوه العيش.", price: 300, tags: ["new"], groups: BURGER, art: { kind: "burger", bun: "sesame", patties: ["beef", "beef"], cheese: null, sauce: "#f6f0dc", toppings: ["pickles", "tomato"] }, tint: C.orange, pop: 5 },
    { cat: "chicken", en: "Hot Honey Chicken", ar: "فراخ هوت هني", descEn: "Crisp chicken thigh, chilli honey, slaw, garlic mayo.", descAr: "وراك فراخ مقرمش، عسل بالشطة، كول سلو ومايونيز ثوم.", price: 310, tags: ["bestseller", "spicy"], groups: CHICKEN, art: { kind: "burger", bun: "brioche", patties: ["chicken"], cheese: null, sauce: "#ff5a1f", toppings: ["slaw", "pickles"] }, tint: C.ketchup, pop: 8 },
    { cat: "chicken", en: "Nashville Hot", ar: "ناشفيل هوت", descEn: "Cayenne-oil-soaked thigh, pickles, comeback sauce.", descAr: "وراك متغرّق في زيت الشطة، مخلل وصوص كم باك.", price: 320, tags: ["spicy"], groups: CHICKEN, art: { kind: "burger", bun: "potato", patties: ["chicken"], cheese: null, sauce: "#c4320f", toppings: ["pickles", "lettuce"] }, tint: C.orange, pop: 4 },
    { cat: "chicken", en: "Crispy Tenders", ar: "تندرز مقرمش", descEn: "Four buttermilk tenders with your choice of dips.", descAr: "أربع قطع تندرز باللبن الرايب مع صوص من اختيارك.", price: 210, groups: ["chicken-heat", "dips"], art: { kind: "side", style: "tenders" }, tint: C.paper, pop: 5 },
    { cat: "chicken", en: "Buffalo Wings", ar: "أجنحة بافلو", descEn: "Six wings tossed in buffalo butter, blue cheese dip.", descAr: "ست أجنحة في زبدة البافلو مع صوص بلو تشيز.", price: 225, tags: ["spicy"], groups: ["chicken-heat", "dips"], art: { kind: "side", style: "wings" }, tint: C.mustard, pop: 4 },
    { cat: "fries", en: "Crinkle Fries", ar: "بطاطس مموجة", descEn: "Crinkle cut, fried twice, salted the second they land.", descAr: "مقطّعة مموجة، متقلية مرتين ومملحة سخنة.", price: 75, tags: ["bestseller", "vegan"], groups: ["fries-size", "dips"], art: crinkle, tint: C.mustard, pop: 9 },
    { cat: "fries", en: "Cheese Ooze Fries", ar: "بطاطس بالجبنة السايحة", descEn: "Crinkle fries under a pour of hot cheddar sauce.", descAr: "بطاطس مموجة تحت صوص شيدر سخن.", price: 125, tags: ["vegetarian"], groups: ["fries-size", "dips"], art: { kind: "fries", style: "cheese", carton: C.char }, tint: C.orange, pop: 6 },
    { cat: "fries", en: "Loaded Ooze Fries", ar: "بطاطس لوديد", descEn: "Cheese sauce, chopped smash patty, pickles, jalapeños.", descAr: "صوص جبنة، لحم سماش مفروم، مخلل وهالابينو.", price: 165, tags: ["bestseller", "spicy"], groups: ["fries-size"], art: { kind: "fries", style: "loaded", carton: C.mustard }, tint: C.ketchup, pop: 7 },
    { cat: "fries", en: "Dukkah Fries", ar: "بطاطس بالدقة", descEn: "Tossed in dukkah, chilli flakes and lemon salt.", descAr: "متقلبة في الدقة، شطة مجروشة وملح بالليمون.", price: 95, tags: ["vegan"], groups: ["fries-size", "dips"], art: { kind: "fries", style: "dukkah", carton: C.paper }, tint: C.pickle, pop: 3 },
    { cat: "sides", en: "Onion Rings", ar: "حلقات بصل", descEn: "Thick-cut rings in a crackly batter, with ooze sauce.", descAr: "حلقات بصل سميكة في عجينة مقرمشة مع صوص أووز.", price: 95, tags: ["vegetarian"], groups: ["dips"], art: { kind: "side", style: "rings" }, tint: C.mustard, pop: 5 },
    { cat: "sides", en: "Fried Pickles", ar: "مخلل مقلي", descEn: "Dill pickle chips, cornmeal crust, ranch for dipping.", descAr: "شرايح مخلل بالشبت في قشرة دقيق ذرة مع رانش.", price: 85, tags: ["vegetarian"], groups: ["dips"], art: { kind: "side", style: "pickles" }, tint: C.pickle, pop: 3 },
    { cat: "sides", en: "Mozzarella Sticks", ar: "أصابع موتزاريلا", descEn: "Five sticks, a very long cheese pull, marinara.", descAr: "خمس أصابع، جبنة بتمطّ لآخر الترابيزة، مع مارينارا.", price: 120, tags: ["vegetarian"], groups: ["dips"], art: { kind: "side", style: "sticks" }, tint: C.paper, pop: 4 },
    { cat: "drinks", en: "Cola", ar: "كولا", descEn: "Ice cold, on tap.", descAr: "ساقعة جداً، من الحنفية.", price: 45, tags: ["vegan"], groups: ["drink-size", "ice"], art: cola, tint: C.ketchup, pop: 8 },
    { cat: "drinks", en: "Hibiscus Cooler", ar: "كركديه ساقع", descEn: "Karkadeh brewed every morning, a little lime, a lot of ice.", descAr: "كركديه بيتعمل كل يوم الصبح، شوية ليمون وتلج كتير.", price: 55, tags: ["bestseller", "vegan"], groups: ["drink-size", "ice"], art: { kind: "drink", style: "glass", liquid: "#b0123a", accent: "#7fc241" }, tint: "#9e1b3c", pop: 6 },
    { cat: "drinks", en: "Mint Lemonade", ar: "ليمون بالنعناع", descEn: "Lemons and fresh mint, blended to order until frosty.", descAr: "ليمون ونعناع فريش، متضرب لحد ما يتلّج.", price: 60, tags: ["vegan"], groups: ["drink-size"], art: { kind: "drink", style: "glass", liquid: "#b9dc6a", accent: C.mustard }, tint: C.pickle, pop: 5 },
    { cat: "drinks", en: "Lotus Shake", ar: "ميلك شيك لوتس", descEn: "Caramelised biscuit spread blended into soft serve.", descAr: "زبدة بسكوت لوتس متضربة مع آيس كريم سوفت.", price: 135, tags: ["bestseller"], groups: ["shake-toppings"], art: { kind: "drink", style: "shake", liquid: "#d99a55", accent: C.char }, tint: C.paper, pop: 6 },
    { cat: "desserts", en: "Ooze Sundae", ar: "صنداي أووز", descEn: "Soft serve, hot fudge, salted peanuts, a cherry.", descAr: "آيس كريم سوفت، فادج سخن، سوداني مملح وكريزة.", price: 95, tags: ["bestseller"], groups: ["shake-toppings"], art: { kind: "dessert", style: "sundae", accent: C.ketchup }, tint: C.mustard, pop: 4 },
    { cat: "desserts", en: "Fudge Brownie", ar: "براوني فادج", descEn: "Crackled top, gooey middle, a scoop of soft serve.", descAr: "وش مشقق، قلب طري ومعاه بولة آيس كريم.", price: 85, tags: ["vegetarian"], art: { kind: "dessert", style: "brownie", accent: C.paper }, tint: C.char, pop: 3 },
    { cat: "desserts", en: "Om Ali Hand Pie", ar: "فطيرة أم علي", descEn: "Fried pastry with milk pudding, nuts and raisins.", descAr: "عجينة مقلية محشية أم علي بالمكسرات والزبيب.", price: 75, tags: ["new"], art: { kind: "dessert", style: "pie", accent: C.pickle }, tint: C.orange, pop: 3 },
    { cat: "combos", en: "The Ooze Combo", ar: "كومبو أووز", descEn: "The Ooze, fries and a drink, for less than buying them apart.", descAr: "الأووز وبطاطس ومشروب، أوفر من لو اشتريتهم لوحدهم.", price: 375, tags: ["bestseller"], groups: ["combo-fries", "combo-drink"], art: { kind: "combo", burger: ooze, fries: crinkle, drink: cola }, tint: C.mustard, pop: 9 },
    { cat: "combos", en: "Hot Honey Combo", ar: "كومبو هوت هني", descEn: "Hot Honey Chicken, fries and a drink.", descAr: "فراخ هوت هني وبطاطس ومشروب.", price: 395, tags: ["spicy"], groups: ["combo-fries", "combo-drink"], art: { kind: "combo", burger: { kind: "burger", bun: "brioche", patties: ["chicken"], cheese: null, sauce: "#ff5a1f", toppings: ["slaw", "pickles"] }, fries: crinkle, drink: { kind: "drink", style: "cup", liquid: "#b0123a", accent: C.mustard } }, tint: C.ketchup, pop: 6 },
  ],
  tables: [
    ...Array.from({ length: 8 }, (_, index) => ({ label: `${index + 1}`, zone: "Indoor", seats: index % 3 === 0 ? 2 : 4 })),
    ...Array.from({ length: 4 }, (_, index) => ({ label: `T${index + 1}`, zone: "Terrace", seats: 6 })),
  ],
};

/* ------------------------------- Habba --------------------------------- */

const cup = (liquid: string, accent: string): DrinkArtSpec => ({ kind: "drink", style: "cup", liquid, accent });
const glass = (liquid: string, accent: string): DrinkArtSpec => ({ kind: "drink", style: "glass", liquid, accent });

export const HABBA: SeedRestaurant = {
  slug: "habba",
  nameEn: "Habba Coffee",
  nameAr: "حبّة",
  taglineEn: "Single-origin coffee and slow mornings. Garden City.",
  taglineAr: "قهوة من مصدر واحد وصباح على مهله. جاردن سيتي.",
  theme: theme("espresso"),
  defaultLocale: "ar",
  categories: [
    { key: "hot", en: "Hot coffee", ar: "قهوة سخنة" },
    { key: "cold", en: "Cold", ar: "ساقع" },
    { key: "bakery", en: "Bakery", ar: "مخبوزات" },
  ],
  groups: [
    { key: "milk", en: "Milk", ar: "اللبن", min: 1, max: 1, options: [["Full cream", "كامل الدسم", 0], ["Oat", "شوفان", 25], ["Almond", "لوز", 25], ["Lactose-free", "خالي من اللاكتوز", 15]] },
    { key: "shots", en: "Extra", ar: "إضافات", min: 0, max: 2, options: [["Extra shot", "شوت زيادة", 30], ["Vanilla syrup", "سيرب فانيليا", 20], ["Hazelnut syrup", "سيرب بندق", 20]] },
    { key: "sugar", en: "Sugar", ar: "السكر", min: 1, max: 1, options: [["No sugar", "سادة", 0], ["Light", "مظبوط", 0], ["Sweet", "زيادة", 0]] },
  ],
  items: [
    { cat: "hot", en: "Espresso", ar: "إسبريسو", descEn: "Ethiopian Guji, bright and floral.", descAr: "جوجي إثيوبي، فاتح وبطعم الورد.", price: 70, groups: ["shots"], art: cup("#3b1d10", "#c9a46a"), tint: "#3a2a22", pop: 6 },
    { cat: "hot", en: "Flat White", ar: "فلات وايت", descEn: "Double ristretto, silky milk.", descAr: "دبل ريستريتو مع لبن ناعم.", price: 95, tags: ["bestseller"], groups: ["milk", "shots"], art: cup("#c89b6d", "#c9a46a"), tint: "#4a3428", pop: 9 },
    { cat: "hot", en: "Spanish Latte", ar: "سبانش لاتيه", descEn: "Condensed milk, espresso, a lot of patience.", descAr: "لبن مكثف وإسبريسو وصبر كتير.", price: 110, tags: ["bestseller"], groups: ["milk", "shots"], art: cup("#d9b48a", "#f3e9dc"), tint: "#3a2a22", pop: 8 },
    { cat: "hot", en: "Turkish Coffee", ar: "قهوة تركي", descEn: "Brewed in a brass kanaka, with cardamom.", descAr: "متعملة في كنكة نحاس بالحبهان.", price: 55, groups: ["sugar"], art: cup("#2a140a", "#c9a46a"), tint: "#4a3428", pop: 7 },
    { cat: "hot", en: "Pistachio Latte", ar: "لاتيه فستق", descEn: "House pistachio paste, espresso, steamed milk.", descAr: "معجون فستق بيتي وإسبريسو ولبن.", price: 125, tags: ["new"], groups: ["milk"], art: cup("#b8c98a", "#c9a46a"), tint: "#33402a", pop: 5 },
    { cat: "cold", en: "Iced Latte", ar: "آيس لاتيه", descEn: "Espresso over cold milk and big ice.", descAr: "إسبريسو على لبن ساقع وتلج كبير.", price: 105, groups: ["milk", "shots"], art: glass("#c89b6d", "#f3e9dc"), tint: "#4a3428", pop: 7 },
    { cat: "cold", en: "Cold Brew", ar: "كولد برو", descEn: "Steeped eighteen hours. Smooth, low acid.", descAr: "متنقوع ١٨ ساعة. ناعم وقليل الحموضة.", price: 100, groups: ["sugar"], art: glass("#2a140a", "#c9a46a"), tint: "#3a2a22", pop: 5 },
    { cat: "cold", en: "Hibiscus Tonic", ar: "تونيك كركديه", descEn: "Aswan hibiscus, tonic, orange peel.", descAr: "كركديه أسواني وتونيك وقشر برتقال.", price: 90, tags: ["vegan"], art: glass("#9e1b3c", "#f2a516"), tint: "#5a1a2a", pop: 4 },
    { cat: "bakery", en: "Almond Croissant", ar: "كرواسون لوز", descEn: "Twice-baked, frangipane, flaked almonds.", descAr: "متخبز مرتين بكريمة اللوز.", price: 85, tags: ["vegetarian"], art: { kind: "dessert", style: "pie", accent: "#c9a46a" }, tint: "#4a3428", pop: 6 },
    { cat: "bakery", en: "Date Cookie", ar: "كوكيز بالعجوة", descEn: "Brown butter, Siwa dates, sea salt.", descAr: "زبدة محمّصة وعجوة سيوة وملح بحري.", price: 50, tags: ["vegetarian"], art: { kind: "dessert", style: "cookie", accent: "#5a3a22" }, tint: "#3a2a22", pop: 5 },
    { cat: "bakery", en: "Basbousa Brownie", ar: "براوني بسبوسة", descEn: "Half brownie, half basbousa, all syrup.", descAr: "نص براوني ونص بسبوسة وكله شربات.", price: 70, tags: ["new"], art: { kind: "dessert", style: "brownie", accent: "#c9a46a" }, tint: "#4a3428", pop: 4 },
  ],
  tables: [
    ...Array.from({ length: 6 }, (_, index) => ({ label: `${index + 1}`, zone: "Salon", seats: 2 })),
    ...Array.from({ length: 3 }, (_, index) => ({ label: `G${index + 1}`, zone: "Garden", seats: 4 })),
  ],
};

export const DEMO_PASSWORD = "sufra-demo";

export const DEMO_USERS = [
  { email: "owner@sufra.demo", name: "Mona Saleh", role: "owner" as const, restaurants: ["ooze", "habba"] },
  { email: "kitchen@sufra.demo", name: "Hassan (Kitchen)", role: "kitchen" as const, restaurants: ["ooze", "habba"] },
  { email: "waiter@sufra.demo", name: "Youssef (Floor)", role: "waiter" as const, restaurants: ["ooze", "habba"] },
];

export const GUEST_NAMES: [string, string][] = [
  ["Nour", "01001234567"], ["Karim", "01112345678"], ["Mariam", "01223456789"], ["Omar", "01534567890"],
  ["Laila", "01045678901"], ["Youssef", "01156789012"], ["Hana", "01267890123"], ["Ziad", "01578901234"],
];
