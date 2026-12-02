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
    name: "Projectors",
    slug: "projectors",
    icon_key: "projector",
    subcategories: [
      { name: "4K Laser Projectors", slug: "4k-laser" },
      { name: "Home Cinema UHD", slug: "home-cinema-uhd" },
      { name: "Ultra Short Throw", slug: "ultra-short-throw" },
      { name: "Native 4K D-ILA", slug: "native-4k" },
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
      { name: "Reference Manual", slug: "reference-manual" },
      { name: "Turntable Accessories", slug: "turntable-accessories" },
    ],
  },
  {
    name: "Amplifiers",
    slug: "amplifiers",
    icon_key: "amplifier",
    subcategories: [
      { name: "Pro Power Amplifiers", slug: "pro-power-amplifiers" },
      { name: "DSP Amplifiers", slug: "dsp-amplifiers" },
      { name: "Touring & Install Amps", slug: "touring-install-amps" },
      { name: "Integrated Amplifiers", slug: "integrated-amplifiers" },
    ],
  },
  {
    name: "Streamers",
    slug: "streamers",
    icon_key: "streamer",
    subcategories: [
      { name: "Multi-Zone Streamers", slug: "multi-zone-streamers" },
      { name: "Network Music Players", slug: "network-music-players" },
      { name: "DAC Streamers", slug: "dac-streamers" },
    ],
  },
  {
    name: "AV Receivers",
    slug: "av-receivers",
    icon_key: "av-receiver",
    subcategories: [
      { name: "7.2 Channel Receivers", slug: "7-2-channel" },
      { name: "9.4 Channel Receivers", slug: "9-4-channel" },
      { name: "Flagship Multi-Channel", slug: "flagship-av" },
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
      { name: "Active & Wireless", slug: "active-wireless" },
    ],
  },
  {
    name: "Subwoofers",
    slug: "subwoofers",
    icon_key: "subwoofer",
    subcategories: [
      { name: "Sealed Reference", slug: "sealed-reference" },
      { name: "Ported Cinema", slug: "ported-cinema" },
      { name: "Powered / Active", slug: "powered-active" },
      { name: "Compact / Slim", slug: "compact-slim" },
    ],
  },
  {
    name: "Home Automation",
    slug: "home-automation",
    icon_key: "home-automation",
    subcategories: [
      { name: "Touch Panels & Hubs", slug: "touch-panels-hubs" },
      { name: "Lighting Automation", slug: "lighting-automation" },
      { name: "Smart Gate & Shade", slug: "smart-gate-shade" },
      { name: "Retrofit Controllers", slug: "retrofit-controllers" },
    ],
  },
  {
    name: "Cables",
    slug: "cables",
    icon_key: "cables",
    subcategories: [
      { name: "Speaker Cables", slug: "speaker-cables" },
      { name: "HDMI & Digital", slug: "hdmi-digital" },
      { name: "RCA & Interconnects", slug: "rca-interconnects" },
      { name: "Subwoofer Cables", slug: "subwoofer-cables" },
    ],
  },
];
