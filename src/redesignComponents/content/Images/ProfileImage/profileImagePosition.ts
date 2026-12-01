/**
 * Profile image crop offsets are stored as a fraction of the rendered image size (unitless), so the
 * same crop renders identically at any root font size and in any container size (crop modal, header).
 */
export type ImagePosition = { x: number; y: number };

export type StoredImagePosition = ImagePosition & { unit: "ratio" };

/**
 * Positions saved before the ratio format were raw px offsets measured on the 18.75rem crop box at
 * the default 16px root font size.
 */
const LEGACY_CROP_BOX_SIZE_PX = 300;

export const CENTERED_IMAGE_POSITION: ImagePosition = { x: 0, y: 0 };

export const toStoredImagePosition = ({ x, y }: ImagePosition): StoredImagePosition => ({ x, y, unit: "ratio" });

export const parseImagePosition = (value: unknown): ImagePosition | null => {
  if (typeof value !== "object" || value == null || !("x" in value) || !("y" in value)) return null;

  const { x, y } = value;
  if (typeof x !== "number" || typeof y !== "number") return null;

  return "unit" in value && value.unit === "ratio"
    ? { x, y }
    : { x: x / LEGACY_CROP_BOX_SIZE_PX, y: y / LEGACY_CROP_BOX_SIZE_PX };
};

/** Keeps the scaled image covering its container: at zoom `s` the image may move (s - 1) / 2 each way. */
export const clampImagePosition = ({ x, y }: ImagePosition, scale: number): ImagePosition => {
  const maxOffset = (scale - 1) / 2;
  if (maxOffset <= 0) return CENTERED_IMAGE_POSITION;

  const clamp = (value: number) => Math.max(-maxOffset, Math.min(maxOffset, value));
  return { x: clamp(x), y: clamp(y) };
};

/** Percentage translates are relative to the image's own size, so no px or rem math is needed. */
export const getImageTransform = (position?: ImagePosition, scale?: number): string | undefined => {
  const transforms: string[] = [];
  if (position != null) transforms.push(`translate(${position.x * 100}%, ${position.y * 100}%)`);
  if (scale != null && !Number.isNaN(scale)) transforms.push(`scale(${scale})`);
  return transforms.length > 0 ? transforms.join(" ") : undefined;
};
