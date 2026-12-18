import { ReactElement, ReactNode } from "react";

import { IButtonProps } from "@/redesignComponents/actions/Buttons/Button/Button";
import { IMultiActionButtonProps } from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";

import { BreadcrumbProps } from "../Breadcrumbs/Breadcrumb";
import { TabBarWriProps } from "../TabBar/TabBar";

export interface ToolbarProps {
  contentLeft: React.ReactNode;
  contentRight?: React.ReactNode;
  contentCenter?: React.ReactNode;
  className?: string;
  classNameContentRight?: string;
  classNameContentCenter?: string;
  classNameContentLeft?: string;
}

export type BulkToolbarActionTone = "default" | "danger";

export type BulkToolbarAction = IButtonProps & {
  id: string;
  tone?: BulkToolbarActionTone;
  infoTooltip?: ReactNode;
  tooltip?: ReactNode;
};

/** An action rendered as a dropdown split button (e.g. Download with several formats). */
export type BulkToolbarMultiAction = {
  id: string;
  multiAction: IMultiActionButtonProps;
};

export type BulkToolbarItem = BulkToolbarAction | BulkToolbarMultiAction;

export interface BulkActionToolbarProps {
  selectedCount: number;
  cancelAction: IButtonProps;
  deleteAction?: BulkToolbarAction;
  actions?: BulkToolbarItem[];
  primaryAction?: IButtonProps | IMultiActionButtonProps;
  infoTooltip?: ReactNode;
}

export interface ToolbarFormProps {
  cancelButtonProps?: IButtonProps;
  primaryButtonProps?: IButtonProps;
  secondaryButtonProps?: IButtonProps;
  tertiaryButtonProps?: IButtonProps;
}

export interface ToolbarSlot {
  title: string;
  description: string;
}

export interface ToolbarObjectProps {
  breadcrumbs: BreadcrumbProps;
  suffix?: React.ReactNode;
  className?: string;
  classNameSuffix?: string;
}

export type ListItemVariant = "data" | "navigation" | "select";

export interface ListItemProps {
  id?: string;
  label: string;
  caption?: string;
  icon?: ReactElement;
  value?: string;
  variant?: ListItemVariant;
  isExpanded?: boolean;
  onItemClick?: () => void;
  ariaLabel?: string;
  disabled?: boolean;
  isHighlighted?: boolean;
}

export interface SearchProps {
  placeholder?: string;
  disabled?: boolean;
  options: ListItemProps[];
  resultsMaxHeight?: string;
  isLoading?: boolean;
  displayResults?: "none" | "text" | "list" | "custom";
  label?: string;
  resetKey?: string | number;
  cacheKey?: string;
  onQueryChange?: (query: string) => void;
  onSearchSubmit?: (query: string) => void;
  onSelect?: (option: ListItemProps) => void;
  value?: string;
  /** The text in the input when it first renders, for an uncontrolled search. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  count?: number;
}

export type SelectedFilter =
  | (string | string[])
  | { category?: string; label: string | string[]; onRemove?: () => void };

export interface ToolbarTableProps {
  search?: SearchProps;
  /** A one-click filter rendered before the Add Filter button. */
  quickFilter?: { label: string; active: boolean; onClick: () => void };
  filters?: IMultiActionButtonProps[];
  onClearFilters: () => void;
  button?: IButtonProps;
  /** Extra controls rendered on the right side, before `button`. */
  actions?: ReactNode;
  /** When set, search and filters are disabled and this message is shown next to a lock icon. */
  lockedMessage?: string;
  className?: string;
  tooltipContent?: string;
  showClearFilters?: boolean;
  onClickFilterButton?: () => void;
  selectedFilters?: SelectedFilter[];
  classNameContentLeft?: string;
  classNameContentSearch?: string;
  showSearchInput?: boolean;
}

export interface ViewToolbarProps {
  tabBar: TabBarWriProps;
}
