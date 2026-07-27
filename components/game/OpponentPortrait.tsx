import Image from "next/image";
import type { BotProfile } from "@/types/poker";

export function OpponentPortrait({ bot, large = false }: { bot: BotProfile; large?: boolean }) {
  return (
    <div className={`avatar opponent-portrait ${large ? "large" : ""}`}>
      <Image
        alt={`${bot.name} opponent portrait`}
        height={large ? 104 : 70}
        src={bot.portrait}
        unoptimized
        width={large ? 104 : 70}
      />
      <span aria-hidden="true">{bot.initials}</span>
    </div>
  );
}
