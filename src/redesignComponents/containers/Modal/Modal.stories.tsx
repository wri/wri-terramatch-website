import { Box, Flex, Text } from "@chakra-ui/react";
import type { Meta, StoryObj } from "@storybook/react";
import React, { FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { MediaDto } from "@/generated/v3/entityService/entityServiceSchemas";
import ButtonGroup from "@/redesignComponents/actions/Buttons/ButtonGroup/ButtonGroup";
import { GalleryImageType } from "@/redesignComponents/containers/Cards/ImageGalleryCard/ImageGalleryCard";
import { ProfileImage } from "@/redesignComponents/content/Images/ProfileImage/ProfileImage";
import {
  ImagePosition,
  parseImagePosition,
  toStoredImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";
import { BASE_FONT_SIZE, RESPONSIVE_FONT_SIZES } from "@/styles/ResponsiveTypography";

import { getThemedColor } from "../../../lib/theme";
import Button from "../../actions/Buttons/Button/Button";
import ModalStory from "./Modal";
import ModalSelectGalleryImages from "./ModalSelectGalleryImages";
import ModalUploadImage from "./ModalUploadImage";

const meta = {
  title: "Redesign Components/Containers/Modal",
  component: ModalStory,
  parameters: {
    layout: "centered"
  },
  tags: ["autodocs"]
} satisfies Meta<typeof ModalStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const ModalContent = ({ isLarge = false }: { isLarge?: boolean }) => {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed border-theme-neutral-700 bg-theme-neutral-200 p-3">
      <div className="flex flex-col">
        <Text textStyle={isLarge ? "600-bold" : "400-bold"} color="neutral.800">
          Detach this instance
        </Text>
        <Text textStyle={isLarge ? "400" : "300"} color="neutral.700">
          To customise the contents of this component, detach the instance by right-clicking the component and selecting
          &nbsp;<strong>&quot;detach instance&quot;</strong>. Read the component design guidance to ensure correct
          usage.
        </Text>
      </div>
      <img
        src="./images/modal-story.png"
        alt="Modal Example"
        width={100}
        height={100}
        className="h-full w-full max-w-[18.25rem] rounded-lg border border-theme-neutral-300 object-cover"
      />
    </div>
  );
};

export const Modal: Story = {
  args: {
    header: (
      <Text textStyle="400-bold" color="neutral.800">
        Title
      </Text>
    ),
    content: <ModalContent />,
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const Small: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent />,
    size: "small",
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const Medium: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent />,
    size: "medium",
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const Large: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent isLarge />,
    size: "large",
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const ExtraLarge: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent isLarge />,
    size: "xlarge",
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const CustomSize: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent />,
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} />
      </>
    );
  }
};

export const WithActions: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent />,
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory
          {...args}
          footer={
            <ButtonGroup
              buttons={[
                {
                  id: "cancel",
                  children: "Cancel",
                  variant: "secondary",
                  onClick: () => {
                    setShowModal(false);
                  }
                },
                {
                  id: "save",
                  children: "Save",
                  onClick: () => {
                    setShowModal(false);
                  }
                }
              ]}
            />
          }
          open={showModal}
          onClose={() => setShowModal(false)}
        />
      </>
    );
  }
};

// Uncomment this when the modal from wri dont crash with the trap focus error.
// export const Draggable: Story = {
//   args: {
//     header: (
//       <p
//         style={{
//           fontWeight: "bold",
//           color: getThemedColor("neutral", 800)
//         }}
//       >
//         Title
//       </p>
//     ),
//     content: <ModalContent />,
//     open: false
//   },
//   render: args => {
//     const [showModal, setShowModal] = useState(false);

//     return (
//       <>
//         <Button onClick={() => setShowModal(true)}>Show Modal</Button>
//         <ModalStory {...args} open={showModal} onClose={() => setShowModal(false)} draggable />
//       </>
//     );
//   }
// };

export const Blocking: Story = {
  args: {
    header: (
      <p
        style={{
          fontWeight: "bold",
          color: getThemedColor("neutral", 800)
        }}
      >
        Title
      </p>
    ),
    content: <ModalContent />,
    open: false
  },
  render: args => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalStory
          {...args}
          footer={
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowModal(false);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setShowModal(false);
                }}
              >
                Save
              </Button>
            </>
          }
          open={showModal}
          onClose={() => setShowModal(false)}
          blocking
        />
      </>
    );
  }
};

/** The subset of a media row that the profile image crop reads and writes. */
type MockMediaRow = Pick<MediaDto, "uuid" | "url" | "profileImageScale" | "profileImagePosition">;

type GallerySelection = { uuid: string; src: string; alt: string; url: string; name: string };

const MOCK_MEDIA_UUID_PREFIX = "mock-media-";

const MOCK_MEDIA_URL_PATTERN = new RegExp(`/entities/v3/files/(${MOCK_MEDIA_UUID_PREFIX}[^/?]+)`);

/** A row saved before the ratio format: raw px offsets from the 300px crop box. */
const LEGACY_PX_ROW: MockMediaRow = {
  uuid: `${MOCK_MEDIA_UUID_PREFIX}legacy`,
  url: "https://i.pravatar.cc/600?img=12",
  profileImageScale: 1.6,
  profileImagePosition: { x: 60, y: -40 }
};

const MOCK_GALLERY_IMAGES: GalleryImageType[] = Array.from({ length: 8 }, (_, i) => ({
  uuid: `${MOCK_MEDIA_UUID_PREFIX}gallery-${i}`,
  src: `https://i.pravatar.cc/600?img=${i + 20}`,
  alt: `Gallery image ${i}`
}));

const ROOT_FONT_SIZES = [BASE_FONT_SIZE, ...RESPONSIVE_FONT_SIZES.map(({ fontSize }) => fontSize)];

const HEADER_PREVIEW_SIZES = [41, 24];

const toMockMediaDto = (row: MockMediaRow): MediaDto => ({
  entityType: "projects",
  entityUuid: "mock-project",
  collectionName: "media",
  thumbUrl: row.url,
  name: "Mock cover",
  fileName: "mock-cover.jpg",
  mimeType: "image/jpeg",
  size: 0,
  lat: null,
  lng: null,
  isPublic: true,
  isCover: true,
  createdAt: new Date(0).toISOString(),
  description: null,
  photographer: null,
  createdByUserName: null,
  ...row
});

const jsonApiMediaResponse = (row: MockMediaRow) =>
  new Response(
    JSON.stringify({
      data: { type: "media", id: row.uuid, attributes: toMockMediaDto(row) },
      meta: { resourceType: "media" }
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );

/**
 * Mocks the media GET / PATCH endpoints the modal calls through `updateMedia` when re-cropping an
 * existing image. PATCH merges the crop attributes into the row, like the real endpoint would.
 * Other requests go to the real fetch.
 */
const useMockMediaBackend = (
  rowRef: React.MutableRefObject<MockMediaRow | null>,
  saveRow: (row: MockMediaRow) => void
) => {
  useEffect(() => {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof URL ? input.toString() : typeof input === "string" ? input : input.url;
      const uuid = url.match(MOCK_MEDIA_URL_PATTERN)?.[1];
      const row = rowRef.current;
      if (uuid == null || row == null) return originalFetch(input, init);

      if (init?.method === "PATCH" && typeof init.body === "string") {
        const { profileImageScale, profileImagePosition } = JSON.parse(init.body).data.attributes;
        const updated = { ...row, uuid, profileImageScale, profileImagePosition };
        saveRow(updated);
        return jsonApiMediaResponse(updated);
      }

      return jsonApiMediaResponse({ ...row, uuid });
    };

    return () => {
      globalThis.fetch = originalFetch;
    };
  }, [rowRef, saveRow]);
};

/** Simulates the `ResponsiveTypography` breakpoints without resizing the window. */
const useRootFontSize = (fontSize: number) => {
  useEffect(() => {
    document.documentElement.style.fontSize = `${fontSize}px`;
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [fontSize]);
};

const ProfileImageCropPlayground: FC = () => {
  const [row, setRow] = useState<MockMediaRow | null>(LEGACY_PX_ROW);
  const rowRef = useRef(row);
  const [rootFontSize, setRootFontSize] = useState<number>(BASE_FONT_SIZE);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [selectedGalleryImage, setSelectedGalleryImage] = useState<GallerySelection | null>(null);

  const saveRow = useCallback((next: MockMediaRow | null) => {
    rowRef.current = next;
    setRow(next);
  }, []);

  useMockMediaBackend(rowRef, saveRow);
  useRootFontSize(rootFontSize);

  // Memoized on the stored value so the modal doesn't reset its drag position on every render.
  const position = useMemo<ImagePosition | undefined>(
    () => parseImagePosition(row?.profileImagePosition) ?? undefined,
    [row?.profileImagePosition]
  );
  const scale = row?.profileImageScale ?? undefined;

  const saveCrop = (uuid: string, url: string, nextScale: number, nextPosition: ImagePosition) =>
    saveRow({ uuid, url, profileImageScale: nextScale, profileImagePosition: toStoredImagePosition(nextPosition) });

  const closeUploadModal = () => {
    setIsUploadOpen(false);
    setSelectedGalleryImage(null);
  };

  return (
    <Flex direction="column" gap={4} className="w-[40rem]">
      <Flex gap={2} alignItems="center" flexWrap="wrap">
        <Text textStyle="300-bold" color="neutral.800">
          Root font size:
        </Text>
        {ROOT_FONT_SIZES.map(fontSize => (
          <Button
            key={fontSize}
            size="small"
            variant={fontSize === rootFontSize ? "primary" : "secondary"}
            onClick={() => setRootFontSize(fontSize)}
          >
            {`${fontSize}px`}
          </Button>
        ))}
      </Flex>

      <Flex gap={6} alignItems="center">
        {HEADER_PREVIEW_SIZES.map(size => (
          <ProfileImage
            key={size}
            size={size}
            alt="Cover preview"
            src={row?.url ?? undefined}
            isAdd={row == null}
            scale={scale}
            position={position}
            onClickEdit={() => setIsUploadOpen(true)}
          />
        ))}
      </Flex>

      <Flex gap={2}>
        <Button onClick={() => setIsUploadOpen(true)}>Edit image</Button>
        <Button variant="secondary" onClick={() => saveRow(LEGACY_PX_ROW)}>
          Reset to legacy px row
        </Button>
      </Flex>

      <Box className="rounded-lg border border-theme-neutral-300 bg-theme-neutral-100 p-3">
        <Text textStyle="200-bold" color="neutral.800">
          Mocked DB row
        </Text>
        <Text as="pre" textStyle="200" color="neutral.800" className="whitespace-pre-wrap">
          {JSON.stringify(row, null, 2)}
        </Text>
      </Box>

      <ModalUploadImage
        open={isUploadOpen}
        onClose={closeUploadModal}
        imgSrc={row?.url ?? undefined}
        mediaUuid={row?.uuid}
        scale={scale}
        positionActive={position}
        selectedGalleryImage={selectedGalleryImage}
        onOpenModalImageGallery={setIsGalleryOpen}
        onUploadFile={(file, nextScale, nextPosition) =>
          saveCrop(`${MOCK_MEDIA_UUID_PREFIX}upload-${file.name}`, URL.createObjectURL(file), nextScale, nextPosition)
        }
        onConfirmGalleryImage={(image, nextScale, nextPosition) =>
          saveCrop(image.uuid, image.url, nextScale, nextPosition)
        }
        onRemoveFile={() => saveRow(null)}
      />
      {isGalleryOpen && (
        <ModalSelectGalleryImages
          open={isGalleryOpen}
          onClose={() => setIsGalleryOpen(false)}
          images={MOCK_GALLERY_IMAGES}
          hasMore={false}
          isLoading={false}
          onLoadMore={() => {}}
          onSelectImage={image => {
            setSelectedGalleryImage({ ...image, url: image.src, name: image.alt });
            setIsGalleryOpen(false);
            setIsUploadOpen(true);
          }}
        />
      )}
    </Flex>
  );
};

/**
 * Saves to a mocked media row so the crop can be checked end to end: the row starts in the legacy px
 * format, saves write the ratio format, and the root font size buttons simulate the responsive
 * breakpoints. The previews should keep the same crop at every font size.
 */
export const ModalUploadImageStory: Story = {
  args: {
    header: <div>ModalUploadImage</div>,
    content: <div>ModalUploadImage</div>,
    open: false
  },
  render: () => <ProfileImageCropPlayground />
};

export const ModalGalleryImagesStory: Story = {
  args: {
    header: <div>ModalGalleryImages</div>,
    content: <div>ModalGalleryImages</div>,
    open: false
  },
  render: () => {
    const [showModal, setShowModal] = useState(false);

    return (
      <>
        <Button onClick={() => setShowModal(true)}>Show Modal</Button>
        <ModalSelectGalleryImages
          open={showModal}
          onClose={() => setShowModal(false)}
          images={Array.from(
            { length: 10 },
            (_, i): GalleryImageType => ({
              uuid: `image-${i}`,
              src: `https://i.pravatar.cc/300?img=${i}`,
              alt: `Image ${i}`
            })
          )}
          hasMore={false}
          isLoading={false}
          onLoadMore={() => {}}
          onSelectImage={() => {}}
        />
      </>
    );
  }
};
