import Image from "next/image";
import type { ReactNode } from "react";
import head from "@/assets/terminal-head.webp";

/** Shows its children on the screen of the head. The screen has room for 632x456. */
export function HeadScreen({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-fit max-w-full">
      {/* Too wide for small windows, which get a plain box instead. The picture's
          black background disappears because "lighten" keeps the brighter colour. */}
      <Image
        src={head}
        alt=""
        unoptimized
        className="hidden h-[1357px] w-[1197px] max-w-none mix-blend-lighten xl:block"
      />
      {/* From xl up, this covers the blue screen in the picture. */}
      <div className="relative overflow-x-auto rounded border border-line bg-terminal p-3 xl:absolute xl:top-[248px] xl:left-[290px] xl:overflow-visible xl:border-0 xl:bg-transparent xl:p-0">
        {children}
      </div>
    </div>
  );
}
