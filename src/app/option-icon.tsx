import type { ComponentProps } from "react";

/** The icons to choose from in the settings, drawn on a 24-unit square. */
export const ICONS = {
  gift: {
    name: "Hədiyyə",
    path: "M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8C10 3 5 3 6 6.500 6.500 8 9 8 12 8ZM12 8c2-5 7-5 6-1.500C17.500 8 15 8 12 8Z",
  },
  star: {
    name: "Ulduz",
    path: "m12 2.500 2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900Z",
  },
  trophy: {
    name: "Kubok",
    path: "M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 15v6M7 21h10",
  },
  crown: { name: "Tac", path: "M3 6l4.500 5L12 4l4.500 7L21 6l-2 11H5ZM5 21h14" },
  medal: {
    name: "Medal",
    path: "M18 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM8.500 10 5 3M15.500 10 19 3M9 3l3 6 3-6M12 13v4",
  },
  gem: { name: "Brilyant", path: "M6 3h12l4 6-10 12L2 9ZM2 9h20M9 9l3 12 3-12-3-6Z" },
  manat: { name: "Manat", path: "M5 19v-6a7 7 0 0 1 14 0v6M12 4v15" },
  coins: {
    name: "Qəpiklər",
    path: "M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM17.500 10.200A6 6 0 1 1 10.200 17.500M7 6h1v4",
  },
  ticket: {
    name: "Bilet",
    path: "M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2ZM13 5v2M13 17v2M13 11v2",
  },
  clock: {
    name: "Saat",
    path: "M21.500 12a9.500 9.500 0 1 1-19 0 9.500 9.500 0 0 1 19 0ZM12 6v6l4 2",
  },
  retry: {
    name: "Təkrar",
    path: "M21 12a9 9 0 1 1-9-9c2.500 0 4.900 1 6.700 2.700L21 8M21 3v5h-5",
  },
  sad: {
    name: "Kədərli üz",
    path: "M21.500 12a9.500 9.500 0 1 1-19 0 9.500 9.500 0 0 1 19 0ZM16 16.500s-1.500-2-4-2-4 2-4 2M9 9.500h.01M15 9.500h.01",
  },
  smile: {
    name: "Gülən üz",
    path: "M21.500 12a9.500 9.500 0 1 1-19 0 9.500 9.500 0 0 1 19 0ZM8 14s1.500 2.500 4 2.500 4-2.500 4-2.500M9 9.500h.01M15 9.500h.01",
  },
  cookie: {
    name: "Peçenye",
    path: "M12 2.500a9.500 9.500 0 1 0 9.500 9.500 4.500 4.500 0 0 1-5-4.500 4.500 4.500 0 0 1-4.500-5ZM8.500 9h.01M8 14.500h.01M12.500 12h.01M14.500 16.500h.01",
  },
  coffee: {
    name: "Qəhvə",
    path: "M4 9h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 10h1a3.500 3.500 0 0 1 0 7h-1M8 2.500v3M13 2.500v3",
  },
  gamepad: {
    name: "Oyun pultu",
    path: "M7 6h10a5 5 0 0 1 5 5v4.500a2.500 2.500 0 0 1-4.500 1.500L16 15H8l-1.500 2A2.500 2.500 0 0 1 2 15.500V11a5 5 0 0 1 5-5ZM6.500 10.500h4M8.500 8.500v4M15 11.500h.01M18 9.500h.01",
  },
  dice: {
    name: "Zər",
    path: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01",
  },
  balloon: {
    name: "Şar",
    path: "M19 9c0 4-3.500 8-7 8s-7-4-7-8a7 7 0 0 1 14 0ZM12 17l-1.500 2h3ZM12 19v3M12 5.500a3.500 3.500 0 0 1 3.500 3.500",
  },
  lightning: { name: "İldırım", path: "M13 2 4 14h7l-1 8 10-12h-7.500Z" },
  heart: {
    name: "Ürək",
    path: "M12 21C5 15.500 2.500 12 2.500 8.500A5 5 0 0 1 12 6.500a5 5 0 0 1 9.500 2C21.500 12 19 15.500 12 21Z",
  },
  rocket: {
    name: "Raket",
    path: "M12 2c4 3 5.500 7 4 13H8C6.500 9 8 5 12 2ZM8 11l-4 4v4l4-2M16 11l4 4v4l-4-2M12 8h.01M10 19l2 3 2-3",
  },
  cake: {
    name: "Tort",
    path: "M4 12h16v9H4ZM4 16c2 2 4 2 5.300 0 1.300 2 4 2 5.400 0 1.300 2 3.300 2 5.300 0M12 12V7M12 3v.5",
  },
  pizza: {
    name: "Pizza",
    path: "M3 6c6-4 12-4 18 0l-9 16ZM4.800 9c5-3 9.400-3 14.400 0M10 12.500h.01M14 13h.01M12 16.500h.01",
  },
  icecream: { name: "Dondurma", path: "M6 10a6 6 0 0 1 12 0ZM7 10l5 12 5-12" },
  bag: {
    name: "Çanta",
    path: "M5 8h14l1 13H4ZM8.500 11V6.500a3.500 3.500 0 0 1 7 0V11",
  },
  percent: {
    name: "Endirim",
    path: "M19 5 5 19M9 6.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z",
  },
  target: {
    name: "Hədəf",
    path: "M21.500 12a9.500 9.500 0 1 1-19 0 9.500 9.500 0 0 1 19 0ZM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 12h.01",
  },
  flag: { name: "Bayraq", path: "M5 22V3c5-2 9 3 14 0v11c-5 3-9-2-14 0" },
  bell: {
    name: "Zəng",
    path: "M6 16v-6a6 6 0 0 1 12 0v6l2 2H4ZM10 21.500h4",
  },
  music: {
    name: "Musiqi",
    path: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  },
  headphones: {
    name: "Qulaqlıq",
    path: "M3 18v-5a9 9 0 0 1 18 0v5M3 14h4v7H5a2 2 0 0 1-2-2ZM21 14h-4v7h2a2 2 0 0 0 2-2Z",
  },
  phone: {
    name: "Telefon",
    path: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM12 18h.01",
  },
  bulb: {
    name: "Lampa",
    path: "M9 18c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8ZM10 21.500h4",
  },
  key: {
    name: "Açar",
    path: "M12 15.500a4.500 4.500 0 1 1-9 0 4.500 4.500 0 0 1 9 0ZM10.700 12.300 20 3M16 7l3 3",
  },
  tshirt: {
    name: "Köynək",
    path: "M8 3 2 7l2.500 4L7 9.500V21h10V9.500l2.500 1.500L22 7l-6-4a4 4 0 0 1-8 0Z",
  },
};

export type IconName = keyof typeof ICONS;

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function Icon({ children, ...svg }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...svg}
    >
      {children}
    </svg>
  );
}

export function OptionIcon({
  icon,
  ...svg
}: { icon: IconName } & ComponentProps<"svg">) {
  return (
    <Icon strokeWidth="2.5" {...svg}>
      <path d={ICONS[icon].path} />
    </Icon>
  );
}
