import type {
  City,
  DestinationTicket,
  NonWildTrainColor,
  PlayerColor,
  RouteDef,
  TrainColor,
} from "./types";

export const MAP_WIDTH = 1800;
export const MAP_HEIGHT = 1240;

export const STARTING_TRAINS = 45;
export const INITIAL_HAND_SIZE = 4;
export const FACE_UP_COUNT = 5;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export const ROUTE_POINTS: Record<1 | 2 | 3 | 4 | 5 | 6, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 10,
  6: 15,
};

export const LONGEST_PATH_BONUS = 10;

export const PLAYER_COLORS: PlayerColor[] = [
  "blue",
  "red",
  "green",
  "yellow",
  "black",
];

export const NON_WILD_COLORS: NonWildTrainColor[] = [
  "pink",
  "white",
  "blue",
  "yellow",
  "orange",
  "black",
  "red",
  "green",
];

export const TRAIN_CARD_DISTRIBUTION: Record<TrainColor, number> = {
  pink: 12,
  white: 12,
  blue: 12,
  yellow: 12,
  orange: 12,
  black: 12,
  red: 12,
  green: 12,
  locomotive: 14,
};

export interface TrainCardMeta {
  color: TrainColor;
  /** Heritage RailGameArt Freight & Fare name */
  label: string;
  /** Classic Ticket to Ride car name */
  carName: string;
  /** Heritage dye hex directly from RailGameArt.html */
  hex: string;
  stroke: string;
  text: string;
  symbol: string;
}

/** Colors and Freight & Fare names faithfully matched to RailGameArt.html */
export const TRAIN_CARD_META: Record<TrainColor, TrainCardMeta> = {
  pink: {
    color: "pink",
    label: "Amethyst",
    carName: "Box · Pink",
    hex: "#6b4266",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "◆",
  },
  white: {
    color: "white",
    label: "Ivory",
    carName: "Passenger · White",
    hex: "#efe6cc",
    stroke: "#8a6424",
    text: "#2a1d10",
    symbol: "○",
  },
  blue: {
    color: "blue",
    label: "Harbor",
    carName: "Tanker · Blue",
    hex: "#35566b",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "▲",
  },
  yellow: {
    color: "yellow",
    label: "Brass",
    carName: "Reefer · Yellow",
    hex: "#c39a2f",
    stroke: "#2a1d10",
    text: "#23170b",
    symbol: "★",
  },
  orange: {
    color: "orange",
    label: "Copper",
    carName: "Freight · Orange",
    hex: "#a85f2a",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "■",
  },
  black: {
    color: "black",
    label: "Soot",
    carName: "Hopper · Black",
    hex: "#27231f",
    stroke: "#8a6424",
    text: "#f1e4c2",
    symbol: "●",
  },
  red: {
    color: "red",
    label: "Oxblood",
    carName: "Coal · Red",
    hex: "#8e2f25",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "✚",
  },
  green: {
    color: "green",
    label: "Moss",
    carName: "Caboose · Green",
    hex: "#4d6138",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "❖",
  },
  locomotive: {
    color: "locomotive",
    label: "Iron Horse",
    carName: "Wild Locomotive",
    hex: "#8a6424",
    stroke: "#2a1d10",
    text: "#f7eed7",
    symbol: "✦",
  },
};

export const PLAYER_COLOR_META: Record<
  PlayerColor,
  { label: string; hex: string; light: string; stroke: string; text: string }
> = {
  blue: {
    label: "Harbor Blue",
    hex: "#244e6b",
    light: "#d4e3ec",
    stroke: "#152d3f",
    text: "#f8f0dc",
  },
  red: {
    label: "Oxblood Red",
    hex: "#8e261d",
    light: "#f2d6d0",
    stroke: "#4a120d",
    text: "#f8f0dc",
  },
  green: {
    label: "Moss Green",
    hex: "#3d5e2f",
    light: "#dae6d3",
    stroke: "#1e3316",
    text: "#f8f0dc",
  },
  yellow: {
    label: "Burnished Brass",
    hex: "#c49324",
    light: "#f7eac4",
    stroke: "#6b4d0e",
    text: "#24190d",
  },
  black: {
    label: "Iron Soot",
    hex: "#25201c",
    light: "#ddd4c5",
    stroke: "#0e0b09",
    text: "#f1e4c2",
  },
};

/**
 * All 36 official Ticket to Ride (USA Edition) cities mapped directly onto
 * RailGameArt.html's 1800x1240 antique North American cartography.
 */
export const CITIES: City[] = [
  { id: "vancouver", name: "Vancouver", x: 212, y: 152, labelDx: -18, labelDy: 6, labelAnchor: "end" },
  { id: "seattle", name: "Seattle", x: 219, y: 237, labelDx: -20, labelDy: 6, labelAnchor: "end" },
  { id: "portland", name: "Portland", x: 209, y: 316, labelDx: -20, labelDy: 6, labelAnchor: "end" },
  { id: "san-francisco", name: "San Francisco", x: 222, y: 585, labelDx: -20, labelDy: 6, labelAnchor: "end" },
  { id: "los-angeles", name: "Los Angeles", x: 324, y: 717, labelDx: -18, labelDy: 16, labelAnchor: "end" },
  { id: "las-vegas", name: "Las Vegas", x: 406, y: 618, labelDx: -18, labelDy: -6, labelAnchor: "end" },
  { id: "phoenix", name: "Phoenix", x: 483, y: 742, labelDy: 32 },
  { id: "salt-lake-city", name: "Salt Lake City", x: 485, y: 482, labelDx: -16, labelDy: -16, labelAnchor: "end" },
  { id: "calgary", name: "Calgary", x: 428, y: 132, labelDy: -22 },
  { id: "helena", name: "Helena", x: 483, y: 273, labelDy: -22 },
  { id: "denver", name: "Denver", x: 665, y: 518, labelDx: 18, labelDy: -16, labelAnchor: "start" },
  { id: "santa-fe", name: "Santa Fe", x: 636, y: 660, labelDx: -18, labelDy: 6, labelAnchor: "end" },
  { id: "el-paso", name: "El Paso", x: 626, y: 798, labelDy: 32 },
  { id: "winnipeg", name: "Winnipeg", x: 825, y: 146, labelDy: -22 },
  { id: "duluth", name: "Duluth", x: 992, y: 266, labelDx: 0, labelDy: -24 },
  { id: "omaha", name: "Omaha", x: 892, y: 461, labelDx: -18, labelDy: -8, labelAnchor: "end" },
  { id: "kansas-city", name: "Kansas City", x: 928, y: 539, labelDx: 16, labelDy: -16, labelAnchor: "start" },
  { id: "oklahoma-city", name: "Oklahoma City", x: 884, y: 650, labelDx: -16, labelDy: 22, labelAnchor: "end" },
  { id: "dallas", name: "Dallas", x: 864, y: 764, labelDx: 18, labelDy: 14, labelAnchor: "start" },
  { id: "houston", name: "Houston", x: 918, y: 868, labelDy: 32 },
  { id: "sault-ste-marie", name: "Sault Ste. Marie", x: 1170, y: 224, labelDy: -22 },
  { id: "chicago", name: "Chicago", x: 1107, y: 440, labelDx: 16, labelDy: -18, labelAnchor: "start" },
  { id: "saint-louis", name: "Saint Louis", x: 1034, y: 558, labelDx: 16, labelDy: -12, labelAnchor: "start" },
  { id: "little-rock", name: "Little Rock", x: 1004, y: 672, labelDx: 16, labelDy: 18, labelAnchor: "start" },
  { id: "new-orleans", name: "New Orleans", x: 1043, y: 862, labelDy: 32 },
  { id: "nashville", name: "Nashville", x: 1148, y: 636, labelDy: -22 },
  { id: "toronto", name: "Toronto", x: 1314, y: 326, labelDy: -22 },
  { id: "montreal", name: "Montreal", x: 1432, y: 232, labelDy: -22 },
  { id: "boston", name: "Boston", x: 1530, y: 422, labelDx: 18, labelDy: 14, labelAnchor: "start" },
  { id: "new-york", name: "New York", x: 1456, y: 482, labelDx: 20, labelDy: 6, labelAnchor: "start" },
  { id: "pittsburgh", name: "Pittsburgh", x: 1302, y: 493, labelDx: 14, labelDy: -18, labelAnchor: "start" },
  { id: "washington", name: "Washington", x: 1410, y: 566, labelDx: 20, labelDy: 8, labelAnchor: "start" },
  { id: "raleigh", name: "Raleigh", x: 1354, y: 650, labelDx: 20, labelDy: 6, labelAnchor: "start" },
  { id: "atlanta", name: "Atlanta", x: 1198, y: 728, labelDx: -18, labelDy: 16, labelAnchor: "end" },
  { id: "charleston", name: "Charleston", x: 1302, y: 763, labelDx: 20, labelDy: 6, labelAnchor: "start" },
  { id: "miami", name: "Miami", x: 1286, y: 1004, labelDx: -18, labelDy: 12, labelAnchor: "end" },
];

export const CITY_MAP: Record<string, City> = Object.fromEntries(
  CITIES.map((c) => [c.id, c])
);

/** All 100 official Ticket to Ride (USA Edition) route segments */
export const ROUTES: RouteDef[] = [
  // Pacific Northwest & West Coast
  { id: "van-sea-1", from: "vancouver", to: "seattle", length: 1, color: "gray", pairId: "van-sea", doubleOffset: -1 },
  { id: "van-sea-2", from: "vancouver", to: "seattle", length: 1, color: "gray", pairId: "van-sea", doubleOffset: 1 },
  { id: "van-cal", from: "vancouver", to: "calgary", length: 3, color: "gray" },
  { id: "sea-por-1", from: "seattle", to: "portland", length: 1, color: "gray", pairId: "sea-por", doubleOffset: -1 },
  { id: "sea-por-2", from: "seattle", to: "portland", length: 1, color: "gray", pairId: "sea-por", doubleOffset: 1 },
  { id: "sea-cal", from: "seattle", to: "calgary", length: 4, color: "gray", curve: 18 },
  { id: "sea-hel", from: "seattle", to: "helena", length: 6, color: "yellow" },
  { id: "por-sf-1", from: "portland", to: "san-francisco", length: 5, color: "green", pairId: "por-sf", doubleOffset: -1, curve: -28 },
  { id: "por-sf-2", from: "portland", to: "san-francisco", length: 5, color: "pink", pairId: "por-sf", doubleOffset: 1, curve: -28 },
  { id: "por-slc", from: "portland", to: "salt-lake-city", length: 6, color: "blue", curve: -16 },
  { id: "sf-la-1", from: "san-francisco", to: "los-angeles", length: 3, color: "yellow", pairId: "sf-la", doubleOffset: -1, curve: -20 },
  { id: "sf-la-2", from: "san-francisco", to: "los-angeles", length: 3, color: "pink", pairId: "sf-la", doubleOffset: 1, curve: -20 },
  { id: "sf-slc-1", from: "san-francisco", to: "salt-lake-city", length: 5, color: "orange", pairId: "sf-slc", doubleOffset: -1 },
  { id: "sf-slc-2", from: "san-francisco", to: "salt-lake-city", length: 5, color: "white", pairId: "sf-slc", doubleOffset: 1 },

  // Southwest & Mountain West
  { id: "la-lv", from: "los-angeles", to: "las-vegas", length: 2, color: "gray" },
  { id: "la-phx", from: "los-angeles", to: "phoenix", length: 3, color: "gray" },
  { id: "la-elp", from: "los-angeles", to: "el-paso", length: 6, color: "black", curve: 36 },
  { id: "lv-slc", from: "las-vegas", to: "salt-lake-city", length: 3, color: "orange", curve: -14 },
  { id: "phx-sfe", from: "phoenix", to: "santa-fe", length: 3, color: "gray" },
  { id: "phx-elp", from: "phoenix", to: "el-paso", length: 3, color: "gray" },
  { id: "phx-den", from: "phoenix", to: "denver", length: 5, color: "white", curve: -18 },
  { id: "slc-hel", from: "salt-lake-city", to: "helena", length: 3, color: "pink" },
  { id: "slc-den-1", from: "salt-lake-city", to: "denver", length: 3, color: "red", pairId: "slc-den", doubleOffset: -1 },
  { id: "slc-den-2", from: "salt-lake-city", to: "denver", length: 3, color: "yellow", pairId: "slc-den", doubleOffset: 1 },

  // Northern Tier & Plains
  { id: "cal-win", from: "calgary", to: "winnipeg", length: 6, color: "white", curve: -14 },
  { id: "cal-hel", from: "calgary", to: "helena", length: 4, color: "gray" },
  { id: "hel-win", from: "helena", to: "winnipeg", length: 4, color: "blue" },
  { id: "hel-dul", from: "helena", to: "duluth", length: 6, color: "orange" },
  { id: "hel-oma", from: "helena", to: "omaha", length: 5, color: "red" },
  { id: "hel-den", from: "helena", to: "denver", length: 4, color: "green" },
  { id: "win-ssm", from: "winnipeg", to: "sault-ste-marie", length: 6, color: "gray", curve: -18 },
  { id: "win-dul", from: "winnipeg", to: "duluth", length: 4, color: "black" },

  // Central & South Central
  { id: "den-oma", from: "denver", to: "omaha", length: 4, color: "pink" },
  { id: "den-kc-1", from: "denver", to: "kansas-city", length: 4, color: "black", pairId: "den-kc", doubleOffset: -1 },
  { id: "den-kc-2", from: "denver", to: "kansas-city", length: 4, color: "orange", pairId: "den-kc", doubleOffset: 1 },
  { id: "den-okc", from: "denver", to: "oklahoma-city", length: 4, color: "red" },
  { id: "den-sfe", from: "denver", to: "santa-fe", length: 2, color: "gray" },
  { id: "sfe-okc", from: "santa-fe", to: "oklahoma-city", length: 3, color: "blue" },
  { id: "sfe-elp", from: "santa-fe", to: "el-paso", length: 2, color: "gray" },
  { id: "elp-okc", from: "el-paso", to: "oklahoma-city", length: 5, color: "yellow", curve: -14 },
  { id: "elp-dal", from: "el-paso", to: "dallas", length: 4, color: "red" },
  { id: "elp-hou", from: "el-paso", to: "houston", length: 6, color: "green", curve: 34 },
  { id: "dul-ssm", from: "duluth", to: "sault-ste-marie", length: 3, color: "gray" },
  { id: "dul-tor", from: "duluth", to: "toronto", length: 6, color: "pink", curve: 18 },
  { id: "dul-chi", from: "duluth", to: "chicago", length: 3, color: "red" },
  { id: "dul-oma-1", from: "duluth", to: "omaha", length: 2, color: "gray", pairId: "dul-oma", doubleOffset: -1 },
  { id: "dul-oma-2", from: "duluth", to: "omaha", length: 2, color: "gray", pairId: "dul-oma", doubleOffset: 1 },
  { id: "oma-chi", from: "omaha", to: "chicago", length: 4, color: "blue" },
  { id: "oma-kc-1", from: "omaha", to: "kansas-city", length: 1, color: "gray", pairId: "oma-kc", doubleOffset: -1 },
  { id: "oma-kc-2", from: "omaha", to: "kansas-city", length: 1, color: "gray", pairId: "oma-kc", doubleOffset: 1 },
  { id: "kc-stl-1", from: "kansas-city", to: "saint-louis", length: 2, color: "blue", pairId: "kc-stl", doubleOffset: -1 },
  { id: "kc-stl-2", from: "kansas-city", to: "saint-louis", length: 2, color: "pink", pairId: "kc-stl", doubleOffset: 1 },
  { id: "kc-okc-1", from: "kansas-city", to: "oklahoma-city", length: 2, color: "gray", pairId: "kc-okc", doubleOffset: -1 },
  { id: "kc-okc-2", from: "kansas-city", to: "oklahoma-city", length: 2, color: "gray", pairId: "kc-okc", doubleOffset: 1 },
  { id: "okc-lr", from: "oklahoma-city", to: "little-rock", length: 2, color: "gray" },
  { id: "okc-dal-1", from: "oklahoma-city", to: "dallas", length: 2, color: "gray", pairId: "okc-dal", doubleOffset: -1 },
  { id: "okc-dal-2", from: "oklahoma-city", to: "dallas", length: 2, color: "gray", pairId: "okc-dal", doubleOffset: 1 },
  { id: "dal-lr", from: "dallas", to: "little-rock", length: 2, color: "gray" },
  { id: "dal-hou-1", from: "dallas", to: "houston", length: 1, color: "gray", pairId: "dal-hou", doubleOffset: -1 },
  { id: "dal-hou-2", from: "dallas", to: "houston", length: 1, color: "gray", pairId: "dal-hou", doubleOffset: 1 },
  { id: "hou-no", from: "houston", to: "new-orleans", length: 2, color: "gray" },

  // Midwest & Mississippi
  { id: "lr-stl", from: "little-rock", to: "saint-louis", length: 2, color: "gray" },
  { id: "lr-nsh", from: "little-rock", to: "nashville", length: 3, color: "white" },
  { id: "lr-no", from: "little-rock", to: "new-orleans", length: 3, color: "green" },
  { id: "stl-chi-1", from: "saint-louis", to: "chicago", length: 2, color: "green", pairId: "stl-chi", doubleOffset: -1 },
  { id: "stl-chi-2", from: "saint-louis", to: "chicago", length: 2, color: "white", pairId: "stl-chi", doubleOffset: 1 },
  { id: "stl-pit", from: "saint-louis", to: "pittsburgh", length: 5, color: "green" },
  { id: "stl-nsh", from: "saint-louis", to: "nashville", length: 2, color: "gray" },
  { id: "chi-tor", from: "chicago", to: "toronto", length: 4, color: "white", curve: 14 },
  { id: "chi-pit-1", from: "chicago", to: "pittsburgh", length: 3, color: "orange", pairId: "chi-pit", doubleOffset: -1 },
  { id: "chi-pit-2", from: "chicago", to: "pittsburgh", length: 3, color: "black", pairId: "chi-pit", doubleOffset: 1 },

  // Northeast & Canada
  { id: "ssm-mtl", from: "sault-ste-marie", to: "montreal", length: 5, color: "black", curve: -18 },
  { id: "ssm-tor", from: "sault-ste-marie", to: "toronto", length: 2, color: "gray" },
  { id: "tor-mtl", from: "toronto", to: "montreal", length: 3, color: "gray" },
  { id: "tor-pit", from: "toronto", to: "pittsburgh", length: 2, color: "gray" },
  { id: "mtl-bos-1", from: "montreal", to: "boston", length: 2, color: "gray", pairId: "mtl-bos", doubleOffset: -1 },
  { id: "mtl-bos-2", from: "montreal", to: "boston", length: 2, color: "gray", pairId: "mtl-bos", doubleOffset: 1 },
  { id: "mtl-nyc", from: "montreal", to: "new-york", length: 3, color: "blue", curve: -12 },
  { id: "bos-nyc-1", from: "boston", to: "new-york", length: 2, color: "yellow", pairId: "bos-nyc", doubleOffset: -1 },
  { id: "bos-nyc-2", from: "boston", to: "new-york", length: 2, color: "red", pairId: "bos-nyc", doubleOffset: 1 },
  { id: "nyc-pit-1", from: "new-york", to: "pittsburgh", length: 2, color: "white", pairId: "nyc-pit", doubleOffset: -1 },
  { id: "nyc-pit-2", from: "new-york", to: "pittsburgh", length: 2, color: "green", pairId: "nyc-pit", doubleOffset: 1 },
  { id: "nyc-dc-1", from: "new-york", to: "washington", length: 2, color: "orange", pairId: "nyc-dc", doubleOffset: -1 },
  { id: "nyc-dc-2", from: "new-york", to: "washington", length: 2, color: "black", pairId: "nyc-dc", doubleOffset: 1 },
  { id: "pit-dc", from: "pittsburgh", to: "washington", length: 2, color: "gray" },
  { id: "pit-ral", from: "pittsburgh", to: "raleigh", length: 2, color: "gray", curve: -14 },
  { id: "pit-nsh", from: "pittsburgh", to: "nashville", length: 4, color: "yellow" },

  // Southeast & Gulf
  { id: "dc-ral-1", from: "washington", to: "raleigh", length: 2, color: "gray", pairId: "dc-ral", doubleOffset: -1 },
  { id: "dc-ral-2", from: "washington", to: "raleigh", length: 2, color: "gray", pairId: "dc-ral", doubleOffset: 1 },
  { id: "ral-nsh", from: "raleigh", to: "nashville", length: 3, color: "black" },
  { id: "ral-atl-1", from: "raleigh", to: "atlanta", length: 2, color: "gray", pairId: "ral-atl", doubleOffset: -1 },
  { id: "ral-atl-2", from: "raleigh", to: "atlanta", length: 2, color: "gray", pairId: "ral-atl", doubleOffset: 1 },
  { id: "ral-cha", from: "raleigh", to: "charleston", length: 2, color: "gray" },
  { id: "nsh-atl", from: "nashville", to: "atlanta", length: 1, color: "gray" },
  { id: "atl-cha", from: "atlanta", to: "charleston", length: 2, color: "gray" },
  { id: "atl-mia", from: "atlanta", to: "miami", length: 5, color: "blue", curve: -22 },
  { id: "atl-no-1", from: "atlanta", to: "new-orleans", length: 4, color: "yellow", pairId: "atl-no", doubleOffset: -1 },
  { id: "atl-no-2", from: "atlanta", to: "new-orleans", length: 4, color: "orange", pairId: "atl-no", doubleOffset: 1 },
  { id: "cha-mia", from: "charleston", to: "miami", length: 4, color: "pink", curve: 26 },
  { id: "no-mia", from: "new-orleans", to: "miami", length: 6, color: "red", curve: 42 },
];

export const ROUTE_MAP: Record<string, RouteDef> = Object.fromEntries(
  ROUTES.map((r) => [r.id, r])
);

/** All 30 official Ticket to Ride (USA Edition) Destination Tickets */
export const DESTINATION_TICKETS: DestinationTicket[] = [
  { id: "t-den-elp", from: "denver", to: "el-paso", points: 4 },
  { id: "t-kc-hou", from: "kansas-city", to: "houston", points: 5 },
  { id: "t-nyc-atl", from: "new-york", to: "atlanta", points: 6 },
  { id: "t-chi-no", from: "chicago", to: "new-orleans", points: 7 },
  { id: "t-cal-slc", from: "calgary", to: "salt-lake-city", points: 7 },
  { id: "t-hel-la", from: "helena", to: "los-angeles", points: 8 },
  { id: "t-dul-hou", from: "duluth", to: "houston", points: 8 },
  { id: "t-ssm-nsh", from: "sault-ste-marie", to: "nashville", points: 8 },
  { id: "t-mtl-atl", from: "montreal", to: "atlanta", points: 9 },
  { id: "t-ssm-okc", from: "sault-ste-marie", to: "oklahoma-city", points: 9 },
  { id: "t-sea-la", from: "seattle", to: "los-angeles", points: 9 },
  { id: "t-chi-sfe", from: "chicago", to: "santa-fe", points: 9 },
  { id: "t-dul-elp", from: "duluth", to: "el-paso", points: 10 },
  { id: "t-tor-mia", from: "toronto", to: "miami", points: 10 },
  { id: "t-por-phx", from: "portland", to: "phoenix", points: 11 },
  { id: "t-dal-nyc", from: "dallas", to: "new-york", points: 11 },
  { id: "t-den-pit", from: "denver", to: "pittsburgh", points: 11 },
  { id: "t-win-lr", from: "winnipeg", to: "little-rock", points: 11 },
  { id: "t-win-hou", from: "winnipeg", to: "houston", points: 12 },
  { id: "t-bos-mia", from: "boston", to: "miami", points: 12 },
  { id: "t-van-sfe", from: "vancouver", to: "santa-fe", points: 13 },
  { id: "t-cal-phx", from: "calgary", to: "phoenix", points: 13 },
  { id: "t-mtl-no", from: "montreal", to: "new-orleans", points: 13 },
  { id: "t-la-chi", from: "los-angeles", to: "chicago", points: 16 },
  { id: "t-sf-atl", from: "san-francisco", to: "atlanta", points: 17 },
  { id: "t-por-nsh", from: "portland", to: "nashville", points: 17 },
  { id: "t-van-mtl", from: "vancouver", to: "montreal", points: 20 },
  { id: "t-la-mia", from: "los-angeles", to: "miami", points: 20 },
  { id: "t-la-nyc", from: "los-angeles", to: "new-york", points: 21 },
  { id: "t-sea-nyc", from: "seattle", to: "new-york", points: 22 },
];
