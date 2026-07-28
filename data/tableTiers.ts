export interface TableTierPresentation {
  order: number;
  name: string;
  material: string;
  roomNote: string;
}

export const tableTiers: TableTierPresentation[] = [
  {
    order: 1,
    name: "House Felt",
    material: "Worn wool · Vinyl rail",
    roomNote: "The neighborhood game",
  },
  {
    order: 2,
    name: "Cardroom Classic",
    material: "Speed cloth · Oak rail",
    roomNote: "A proper cardroom seat",
  },
  {
    order: 3,
    name: "Grinder Reserve",
    material: "Tournament felt · Walnut rail",
    roomNote: "Brass-trimmed regulars table",
  },
  {
    order: 4,
    name: "High-Roller Salon",
    material: "Emerald velvet · Black lacquer",
    roomNote: "Private-room appointments",
  },
  {
    order: 5,
    name: "Championship Gold",
    material: "Pro speed cloth · Gold inlay",
    roomNote: "The feature table",
  },
];

export const tableTierByOrder = Object.fromEntries(
  tableTiers.map((tier) => [tier.order, tier]),
) as Record<number, TableTierPresentation>;
