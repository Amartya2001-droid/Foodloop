import { useEffect, useState } from "react";
import { isAiEnabled } from "./client";

/** undefined while checking, then true or false. */
export function useAiEnabled(): boolean | undefined {
  const [enabled, setEnabled] = useState<boolean>();
  useEffect(() => {
    let live = true;
    void isAiEnabled().then((on) => live && setEnabled(on));
    return () => {
      live = false;
    };
  }, []);
  return enabled;
}
