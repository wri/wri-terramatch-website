export type FilterChangeSource = "clearAll" | "filters" | "quickFilter";
export type NeedsActionChange = "applied" | "removed";

export const getNeedsActionChange = (source: FilterChangeSource, active: boolean): NeedsActionChange | undefined => {
  if (source === "quickFilter") return active ? "removed" : "applied";
};
