export interface SubcategoryNav {
  name: string;
  slug: string;
}

export interface CategoryNav {
  name: string;
  slug: string;
  icon_key: string;
  subcategories: SubcategoryNav[];
}

export const NAVIGATION_CATEGORIES: CategoryNav[] = [
  {
    name: "Amplifiers",
    slug: "amplifiers",
    icon_key: "amplifier",
    subcategories: [
      { name: "Integrated Amplifiers", slug: "integrated-amplifiers" },
      { name: "Power Amplifiers", slug: "power-amplifiers" },
      { name: "Pre-Amplifiers", slug: "pre-amplifiers" },
      { name: "Stereo / AV Receivers", slug: "stereo-av-receivers" },
      { name: "Tube Amplifiers", slug: "tube-amplifiers" },
      { name: "Phono Stages", slug: "phono-stages" },
    ],
  },
  {
    name: "Turntables",
    slug: "turntables",
    icon_key: "turntable",
    subcategories: [
      { name: "Belt-Drive", slug: "belt-drive" },
      { name: "Direct-Drive", slug: "direct-drive" },
      { name: "Automatic", slug: "automatic" },
      { name: "DJ Turntables", slug: "dj-turntables" },
      { name: "Turntable Accessories", slug: "turntable-accessories" },
    ],
  },
  {
    name: "Speakers",
    slug: "speakers",
    icon_key: "speaker",
    subcategories: [
      { name: "Bookshelf", slug: "bookshelf" },
      { name: "Floor-standing (Tower)", slug: "floor-standing" },
      { name: "Center Channel", slug: "center-channel" },
      { name: "Surround / Satellite", slug: "surround-satellite" },
      { name: "In-Wall / In-Ceiling", slug: "in-wall-in-ceiling" },
      { name: "Outdoor", slug: "outdoor" },
      { name: "Portable / Bluetooth", slug: "portable-bluetooth" },
    ],
  },
  {
    name: "Woofers",
    slug: "woofers",
    icon_key: "woofer",
    subcategories: [
      { name: "Component Woofers", slug: "component-woofers" },
      { name: "Coaxial Woofers", slug: "coaxial-woofers" },
      { name: "Car Woofers", slug: "car-woofers" },
      { name: "Home Theater Woofers", slug: "home-theater-woofers" },
    ],
  },
  {
    name: "Subwoofers",
    slug: "subwoofers",
    icon_key: "subwoofer",
    subcategories: [
      { name: "Powered / Active", slug: "powered-active" },
      { name: "Passive", slug: "passive" },
      { name: "Car Subwoofers", slug: "car-subwoofers" },
      { name: "Home Theater Subwoofers", slug: "home-theater-subwoofers" },
      { name: "Compact / Slim", slug: "compact-slim" },
    ],
  },
];
