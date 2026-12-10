"use client";
import { useSyncExternalStore } from "react";

const assinarNada = () => () => {};

/** true somente no navegador, depois da hidratação. */
export function useHidratado() {
  return useSyncExternalStore(
    assinarNada,
    () => true,
    () => false,
  );
}
