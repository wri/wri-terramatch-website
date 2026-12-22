export type ImagePosition = { x: number; y: number };

export type StoredImagePosition = ImagePosition & { unit: "ratio" };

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

export const clampImagePosition = ({ x, y }: ImagePosition, scale: number): ImagePosition => {
  const maxOffset = (scale - 1) / 2;
  if (maxOffset <= 0) return CENTERED_IMAGE_POSITION;

  const clamp = (value: number) => Math.max(-maxOffset, Math.min(maxOffset, value));
  return { x: clamp(x), y: clamp(y) };
};

export const getImageTransform = (position?: ImagePosition, scale?: number): string | undefined => {
  const transforms: string[] = [];
  if (position != null) transforms.push(`translate(${position.x * 100}%, ${position.y * 100}%)`);
  if (scale != null && !Number.isNaN(scale)) transforms.push(`scale(${scale})`);
  return transforms.length > 0 ? transforms.join(" ") : undefined;
};

export type EditableImage = { uuid: string; src?: string; scale?: number; position?: ImagePosition };

/** Converts stored media into the values the image editor works with. */
export const toEditableImage = (media: {
  uuid: string;
  url: string | null;
  profileImageScale: number | null;
  profileImagePosition: unknown;
}): EditableImage => {
  const scale = Number(media.profileImageScale);
  return {
    uuid: media.uuid,
    src: media.url ?? undefined,
    scale: media.profileImageScale == null || Number.isNaN(scale) ? undefined : scale,
    position: parseImagePosition(media.profileImagePosition) ?? undefined
  };
};
