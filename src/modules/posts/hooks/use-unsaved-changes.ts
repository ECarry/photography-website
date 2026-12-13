import { useEffect } from "react";

export function useUnsavedChanges(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return function confirmLeave() {
    return (
      !unsaved || window.confirm("Discard unsaved changes and return to posts?")
    );
  };
}
