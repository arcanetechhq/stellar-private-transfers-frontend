import { useRef } from "react";

export function useControlActivity(busy: boolean): {
  shownId: string;
  mark: (id: string) => void;
} {
  const activeId = useRef("");
  return {
    shownId: busy ? activeId.current : "",
    mark(id: string) {
      activeId.current = id;
    },
  };
}
