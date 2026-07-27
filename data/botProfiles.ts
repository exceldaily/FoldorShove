import type { BotProfile } from "@/types/poker";

export const botProfiles: BotProfile[] = [
  {
    id: "rock", name: "The Rock", initials: "RK", portrait: "/opponents/rock.webp",
    description: "Patient, narrow ranges, almost no large bluffs.",
    aggression: 28, bluffFrequency: 12, callingTendency: 30, tightness: 92,
    preferredBetSizes: [50, 75], rangeAdjustment: "Heavily weighted toward value after large bets.",
  },
  {
    id: "maniac", name: "The Maniac", initials: "MN", portrait: "/opponents/maniac.webp",
    description: "Relentless pressure from value hands, draws, and air.",
    aggression: 94, bluffFrequency: 76, callingTendency: 58, tightness: 18,
    preferredBetSizes: [66, 100, 150], rangeAdjustment: "Adds weak pairs, missed draws, and pure bluffs.",
  },
  {
    id: "station", name: "Calling Station", initials: "CS", portrait: "/opponents/station.webp",
    description: "Calls too wide, pays off value, rarely fires big bluffs.",
    aggression: 20, bluffFrequency: 10, callingTendency: 94, tightness: 26,
    preferredBetSizes: [33, 50], rangeAdjustment: "Reaches later streets with many weak made hands.",
  },
  {
    id: "grinder", name: "The Grinder", initials: "GR", portrait: "/opponents/grinder.webp",
    description: "Balanced, position-aware, and mathematically disciplined.",
    aggression: 64, bluffFrequency: 38, callingTendency: 58, tightness: 61,
    preferredBetSizes: [33, 66, 75], rangeAdjustment: "Uses credible value-to-bluff combinations.",
  },
  {
    id: "trapper", name: "The Trapper", initials: "TR", portrait: "/opponents/trapper.webp",
    description: "Checks strong hands and springs carefully timed raises.",
    aggression: 47, bluffFrequency: 24, callingTendency: 66, tightness: 72,
    preferredBetSizes: [50, 100], rangeAdjustment: "Contains more slow-played premiums and check-raises.",
  },
];

export const botById = Object.fromEntries(botProfiles.map((bot) => [bot.id, bot])) as Record<BotProfile["id"], BotProfile>;
