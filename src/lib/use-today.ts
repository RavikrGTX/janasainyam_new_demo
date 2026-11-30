"use client";

import { useSyncExternalStore } from "react";
import { todayInIndia } from "./dates";

const noopSubscribe = () => () => {};

/**
 * Today's date in India ("YYYY-MM-DD") on the client, null during server
 * render. Pages are cached, so "today" must be decided in the browser.
 */
export function useToday(): string | null {
  return useSyncExternalStore(noopSubscribe, todayInIndia, () => null);
}
