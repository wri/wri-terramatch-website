import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { isEmpty, isEqual } from "lodash";
import { ComponentProps, FC, useCallback, useEffect, useRef, useState } from "react";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import MultiActionButton from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";
import Tooltip from "@/redesignComponents/actions/Tooltip/Tooltip";
import Search from "@/redesignComponents/Forms/Actions/Search/Search";
import { CloseIcon, FilterIcon, InfoIcon, LockIcon } from "@/redesignComponents/foundations/Icons";
import SimpleDivider from "@/redesignComponents/miscellaneous/Dividers/SimpleDivider";

import Toolbar from "../Toolbar";
import { SearchProps, ToolbarTableProps } from "../ToolBar.type";
import FilterTag from "./FilterTag";

/**
 * Keeps the previous reference while the content is equal. The Search re-runs its filter whenever its options
 * change identity, so callers that build a new array on every render would otherwise loop.
 */
const useStableValue = <T,>(value: T): T => {
  const ref = useRef(value);
  if (!isEqual(ref.current, value)) ref.current = value;
  return ref.current;
};

const MAX_INLINE_FILTERS_REM = 45;
const INLINE_FILTERS_SPACING_REM = 5;

const ToolbarTable: FC<ToolbarTableProps> = ({
  search,
  quickFilter,
  filters,
  button,
  actions,
  lockedMessage,
  className,
  onClearFilters,
  tooltipContent,
  showClearFilters = true,
  onClickFilterButton,
  selectedFilters,
  classNameContentLeft,
  classNameContentSearch,
  showSearchInput = false
}) => {
  const t = useT();
  const queryRef = useRef("");
  const stableOptions = useStableValue(search?.options);
  const isLocked = lockedMessage != null;

  const cacheKey = search?.cacheKey;
  const [cachedSearchKeys, setCachedSearchKeys] = useState<string[]>([]);
  if (cacheKey != null && !cachedSearchKeys.includes(cacheKey)) {
    setCachedSearchKeys([...cachedSearchKeys, cacheKey]);
  }

  const onQueryChange = search?.onQueryChange;
  const onSearchChange = search?.onChange;
  const onSearchSubmit = search?.onSearchSubmit;

  const handleSearchChange = useCallback(
    (query: string) => {
      queryRef.current = query;
      onQueryChange?.(query);
      onSearchChange?.(query);
    },
    [onQueryChange, onSearchChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        onSearchSubmit?.(queryRef.current);
      }
    },
    [onSearchSubmit]
  );

  const hasContentRight = actions != null || button != null || !isEmpty(tooltipContent);
  const hasSelectedFilters = selectedFilters != null && selectedFilters.length > 0;

  const containerRef = useRef<HTMLDivElement>(null);
  const leadingRef = useRef<HTMLDivElement>(null);
  const trailingRef = useRef<HTMLDivElement>(null);
  const filtersMeasureRef = useRef<HTMLDivElement>(null);
  const [stackFilters, setStackFilters] = useState(false);
  const canStackFilters = hasSelectedFilters && hasContentRight;

  useEffect(() => {
    const container = containerRef.current;
    if (!canStackFilters || container == null) {
      setStackFilters(false);
      return;
    }

    const updateStackFilters = () => {
      const remSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const leadingWidth = leadingRef.current?.offsetWidth ?? 0;
      const trailingWidth = trailingRef.current?.offsetWidth ?? 0;
      const filtersWidth = (filtersMeasureRef.current?.offsetWidth ?? 0) + INLINE_FILTERS_SPACING_REM * remSize;
      const availableWidth = container.clientWidth - leadingWidth - trailingWidth;
      setStackFilters(availableWidth < Math.min(filtersWidth, MAX_INLINE_FILTERS_REM * remSize));
    };

    const observer = new ResizeObserver(updateStackFilters);
    observer.observe(container);
    if (leadingRef.current != null) observer.observe(leadingRef.current);
    if (trailingRef.current != null) observer.observe(trailingRef.current);
    if (filtersMeasureRef.current != null) observer.observe(filtersMeasureRef.current);
    return () => observer.disconnect();
  }, [canStackFilters]);

  const filterGroupContent = (
    <>
      {filters != null && filters.length > 0 ? (
        <Flex className="text-14 text-theme-neutral-900 flex-wrap items-center gap-3">
          {t("Filter by:")}

          {filters.map((filter, index) => (
            <MultiActionButton key={index} {...filter} size="small" />
          ))}
        </Flex>
      ) : (
        <Button
          variant="secondary"
          size="small"
          onClick={onClickFilterButton}
          leftIcon={<FilterIcon />}
          disabled={isLocked}
        >
          {selectedFilters && selectedFilters.length > 0
            ? t("Filter" + " (" + selectedFilters.length + ")")
            : t("Add Filter")}
        </Button>
      )}
      {isLocked && (
        <Flex className="items-center gap-1.5">
          <LockIcon boxSize="0.875rem" color="neutral.700" />
          <Text textStyle="300" color="neutral.700">
            {lockedMessage}
          </Text>
        </Flex>
      )}
      <FilterTag selectedFilters={selectedFilters} />

      {showClearFilters && (
        <Button variant="secondary" size="small" leftIcon={<CloseIcon />} disabled={isLocked} onClick={onClearFilters}>
          {t("Clear All Filters")}
        </Button>
      )}
    </>
  );
  const filterGroup = <Flex className="min-w-0 items-center gap-4 mobile:w-full">{filterGroupContent}</Flex>;

  return (
    <Box ref={containerRef} position="relative">
      {canStackFilters && (
        <Flex
          ref={filtersMeasureRef}
          aria-hidden
          className="pointer-events-none invisible absolute top-0 left-0 h-0 w-max items-center gap-4 overflow-hidden"
        >
          {filterGroupContent}
        </Flex>
      )}
      <Toolbar
        className={classNames(
          "max-w-full gap-4 mobile:mb-6 mobile:flex-col mobile:!items-start mobile:gap-0",
          { "flex-wrap": stackFilters },
          className
        )}
        classNameContentLeft={classNames(
          "!max-w-full mobile:w-full",
          { "min-w-0 flex-1 !shrink ": hasContentRight },
          classNameContentLeft
        )}
        contentLeft={
          <Flex className="min-w-0 max-w-full items-center gap-4 mobile:w-full mobile:flex-col mobile:items-start mobile:gap-0 mobile:gap-y-4 ">
            <Flex
              ref={leadingRef}
              className="min-w-max items-center gap-4 mobile:w-full mobile:min-w-0 mobile:flex-col mobile:items-start mobile:gap-0 mobile:gap-y-4"
            >
              {search != null && (
                <Flex className="w-full min-w-max max-w-max items-center gap-4 mobile:min-w-0 mobile:max-w-full">
                  {!showSearchInput &&
                    (cacheKey == null ? [search.resetKey ?? "search"] : cachedSearchKeys).map(key => (
                      <Box
                        key={key}
                        onKeyDown={handleKeyDown}
                        className={classNames(classNameContentSearch, { hidden: cacheKey != null && key !== cacheKey })}
                      >
                        <Search
                          {...({
                            placeholder: search.placeholder,
                            disabled: search.disabled === true || isLocked,
                            options: stableOptions,
                            resultsMaxHeight: search.resultsMaxHeight,
                            isLoading: search.isLoading,
                            displayResults: search.displayResults ?? "none",
                            value: search.value,
                            onChange: handleSearchChange,
                            size: "default"
                          } as SearchProps)}
                          onSelect={search.onSelect as ComponentProps<typeof Search>["onSelect"]}
                        />
                      </Box>
                    ))}

                  {(search.count != null || search.label != null) && (
                    <Flex className="flex-shrink-0 items-center gap-1 whitespace-nowrap">
                      <Text textStyle="400-bold" color="primary.900">
                        {search.count != null ? `${search.count.toLocaleString("en-US")}` : ""}
                      </Text>

                      <Text textStyle="400" color="primary.900">
                        {search.label}
                      </Text>
                    </Flex>
                  )}
                </Flex>
              )}

              {quickFilter != null && (
                <Button
                  className={classNames("shrink-0", {
                    "!border-theme-success-300 !bg-theme-success-100 !text-theme-success-900": quickFilter.active
                  })}
                  variant="secondary"
                  size="small"
                  rightIcon={quickFilter.active ? <CloseIcon boxSize={2.5} color="success.900" /> : undefined}
                  disabled={isLocked}
                  onClick={quickFilter.onClick}
                >
                  {quickFilter.label}
                </Button>
              )}
            </Flex>

            {!stackFilters && search != null && (filters != null || selectedFilters != null) && (
              <SimpleDivider backgroundColor="neutral.500" className="!h-4 !w-[0.0625rem] mobile:hidden" />
            )}

            {!stackFilters && filterGroup}
          </Flex>
        }
        contentCenter={stackFilters ? filterGroup : undefined}
        classNameContentCenter={classNames({
          "order-last min-w-0 basis-full mobile:order-none mobile:w-full": stackFilters
        })}
        contentRight={
          <Flex ref={trailingRef} gap={2} alignItems="center" justifyContent="right">
            {actions}
            {button != null && <Button {...button} size="small" />}

            {tooltipContent && (
              <Tooltip content={tooltipContent} position="top">
                <InfoIcon className="text-theme-neutral-800" />
              </Tooltip>
            )}
          </Flex>
        }
      />
    </Box>
  );
};

export default ToolbarTable;
