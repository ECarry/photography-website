import { useRef, useState } from "react";
import { toast } from "sonner";
import { useFileUpload } from "@/modules/s3/hooks/use-file-upload";
import {
  type TExifData,
  type TImageInfo,
  getPhotoExif,
  getImageInfo,
} from "@/modules/photos/lib/utils";
import { DEFAULT_PHOTOS_UPLOAD_FOLDER } from "@/constants";
import { logger } from "@/lib/logger";
import type { AllowedUploadFolder } from "@/modules/s3/lib/upload-client";

interface UsePhotoUploadProps {
  folder?: AllowedUploadFolder;
  onUploadSuccess?: (
    url: string,
    exif: TExifData | null,
    imageInfo: TImageInfo,
    deleteToken?: string,
  ) => void;
}

export function usePhotoUpload({
  folder = DEFAULT_PHOTOS_UPLOAD_FOLDER,
  onUploadSuccess,
}: UsePhotoUploadProps) {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [exif, setExif] = useState<TExifData | null>(null);
  const [imageInfo, setImageInfo] = useState<TImageInfo | null>(null);

  const upload = useFileUpload();

  const uploadInFlight = useRef(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (file: File) => {
    if (uploadInFlight.current) return;
    uploadInFlight.current = true;
    setUploadProgress(0);
    setUploadError(null);
    try {
      setIsUploading(true);
      const [exifData, imageInfo] = await Promise.all([
        getPhotoExif(file),
        getImageInfo(file),
      ]);
      setExif(exifData);
      setImageInfo(imageInfo);

      const { publicUrl, deleteToken } = await upload(
        file,
        folder,
        setUploadProgress,
      );

      setUploadedImageUrl(publicUrl);
      toast.success("Photo uploaded successfully!");
      onUploadSuccess?.(publicUrl, exifData, imageInfo, deleteToken);
    } catch (error) {
      setExif(null);
      setImageInfo(null);
      setUploadedImageUrl(null);

      logger.error("Photo upload failed", error);
      const message = error instanceof Error ? error.message : "Failed to upload photo";
      setUploadError(message);
      toast.error(message);
    } finally {
      uploadInFlight.current = false;
      setIsUploading(false);
    }
  };

  return {
    isUploading,
    uploadError,
    uploadProgress,
    uploadedImageUrl,
    exif,
    imageInfo,
    handleUpload,
  };
}
