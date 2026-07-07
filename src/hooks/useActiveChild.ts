import { useEffect, useState } from "react";

const KEY = "dreamnest.active-child";

export function useActiveChild() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(localStorage.getItem(KEY));
  }, []);
  const setActive = (next: string | null) => {
    if (next) localStorage.setItem(KEY, next);
    else localStorage.removeItem(KEY);
    setId(next);
  };
  return { activeChildId: id, setActiveChild: setActive };
}
