import { useState } from "react";
import { Confirm, ImageField, ImageInput, ImageInputProps } from "react-admin";

import { deleteMedia } from "@/connections/Media";
import { UploadedFile } from "@/types/common";

const IMAGE_ACCEPT = { "image/png": [], "image/jpeg": [] };

export const ImageUploadInput = (props: ImageInputProps) => {
  const [removeImage, setRemoveImage] = useState<any>(null);
  const [showModal, setShowModal] = useState<any>(false);

  return (
    <>
      <ImageInput
        {...props}
        accept={IMAGE_ACCEPT}
        maxSize={10 * 1024 * 1024}
        validateFileRemoval={async (file: UploadedFile) => {
          if (file.uuid) {
            setShowModal(true);
            return new Promise((resolve, reject) => {
              setRemoveImage({
                fileName: file.fileName,
                delete: () => {
                  deleteMedia(file.uuid);
                  return resolve(true);
                },
                cancel: () => reject(false)
              });
            });
          } else {
            return Promise.resolve(true);
          }
        }}
      >
        <>
          <ImageField source="url" />
          <ImageField source="src" />
        </>
      </ImageInput>
      <Confirm
        isOpen={showModal}
        title="Delete image!"
        content={`${removeImage ? removeImage.fileName : ""} will be deleted, even if you hit cancel on the form.`}
        onConfirm={() => {
          setShowModal(false);
          removeImage && removeImage.delete();
        }}
        onClose={() => {
          setShowModal(false);
          removeImage && removeImage.cancel();
        }}
      />
    </>
  );
};
