// Kept free of UI imports so that non-rendering code can resolve a tree species question's collection.
export function resolveTreeSpeciesFormCollection(
  collection: string | null | undefined,
  linkedFieldKey: string | null | undefined
): string {
  if (collection != null && String(collection).trim() !== "") {
    return collection;
  }
  if (linkedFieldKey === "site-rep-rel-anr-tree-species") {
    return "anr";
  }
  if (
    linkedFieldKey === "site-rel-established-tree-species" ||
    linkedFieldKey === "site-rep-rel-established-tree-species"
  ) {
    return "established";
  }
  if (linkedFieldKey === "site-rep-rel-invasive-tree-species") {
    return "invasive";
  }
  return "";
}
