import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function useUnsavedChanges(unsaved: boolean) {
  const router = useRouter();
  const [destination, setDestination] = useState<string>();

  useEffect(() => {
    if (!unsaved) return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    function onLink(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) return;
      const url = new URL(link.href, location.href);
      if (
        url.origin !== location.origin ||
        url.protocol !== location.protocol ||
        (url.pathname === location.pathname && url.search === location.search)
      ) return;
      event.preventDefault();
      event.stopPropagation();
      setDestination(url.href);
    }

    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", onLink, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", onLink, true);
    };
  }, [unsaved]);

  return {
    open: !!destination,
    back() {
      if (unsaved) setDestination("/dashboard/posts");
      else router.push("/dashboard/posts");
    },
    cancel: () => setDestination(undefined),
    leave() {
      if (destination) router.push(destination);
      setDestination(undefined);
    },
  };
}
