import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDropzone, type DropzoneOptions } from "react-dropzone";
import { IMAGE_SIZE_LIMIT } from "@/constants";
import FileUploader from "../ui/components/file-uploader";
import {
  useCoverUpload,
  type FileUploaderProps,
} from "../hooks/use-cover-upload";
import { s3Client } from "../lib/upload-client";

const { presign, remove } = vi.hoisted(() => ({
  presign: vi.fn(),
  remove: vi.fn(),
}));

vi.unmock("react");
vi.mock("react-dropzone", () => ({ useDropzone: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("../lib/upload-client", () => ({ s3Client: { upload: vi.fn() } }));
vi.mock("@tanstack/react-query", () => ({
  useMutation: (options: unknown) => options,
}));
vi.mock("@/trpc/client", () => ({
  useTRPC: () => ({
    s3: {
      createPresignedUrl: { mutationOptions: () => ({ mutateAsync: presign }) },
      deleteFile: { mutationOptions: () => ({ mutateAsync: remove }) },
    },
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("React", React);
});
afterEach(() => vi.unstubAllGlobals());

function renderUpload(props: FileUploaderProps) {
  const capture = vi.fn<(result: ReturnType<typeof useCoverUpload>) => void>();
  function Capture() {
    capture(useCoverUpload(props));
    return null;
  }
  renderToStaticMarkup(React.createElement(Capture));
  return capture.mock.calls[0][0];
}

describe("cover uploads", () => {
  it("disables selection and replacement while the form is saving", () => {
    vi.mocked(useDropzone).mockReturnValue({
      getRootProps: () => ({}),
      getInputProps: () => ({}),
      open: vi.fn(),
    } as unknown as ReturnType<typeof useDropzone>);
    const html = renderToStaticMarkup(
      React.createElement(FileUploader, { value: "old.jpg", disabled: true }),
    );
    const options: DropzoneOptions = vi.mocked(useDropzone).mock.calls[0][0]!;
    expect(options).toMatchObject({
      disabled: true,
      multiple: false,
      maxSize: IMAGE_SIZE_LIMIT,
    });
    expect(html.match(/<button[^>]*disabled/g)).toHaveLength(2);
  });

  it("presigns once with the file size and publishes the stored key only after upload", async () => {
    const file = new File(["data"], "test.jpg", { type: "image/jpeg" });
    const onUploadSuccess = vi.fn();
    const onUploadStateChange = vi.fn();
    const uploader = renderUpload({
      folder: "posts",
      onUploadSuccess,
      onUploadStateChange,
    });
    presign.mockResolvedValue({
      presignedUrl: "upload-url",
      key: "posts/new.jpg",
      deleteToken: "test",
    });
    vi.mocked(s3Client.upload).mockImplementation(
      async ({ folder, getUploadUrl }) => {
        const result = await getUploadUrl({
          filename: file.name,
          contentType: "image/jpeg",
          folder,
        });
        expect(onUploadSuccess).not.toHaveBeenCalled();
        expect(result).toMatchObject({
          uploadUrl: "upload-url",
          deleteToken: "test",
        });
        return result;
      },
    );
    await Promise.all([uploader.start(file), uploader.start(file)]);
    expect(presign).toHaveBeenCalledTimes(1);
    expect(presign).toHaveBeenCalledWith({
      filename: file.name,
      contentType: file.type,
      size: file.size,
      folder: "posts",
    });
    expect(onUploadSuccess).toHaveBeenCalledWith("posts/new.jpg");
    expect(onUploadStateChange.mock.calls).toEqual([[true], [false]]);
  });

  it("leaves the previous cover intact and releases the upload lock on failure", async () => {
    const file = new File(["data"], "test.jpg");
    const onUploadSuccess = vi.fn();
    const uploader = renderUpload({ value: "old.jpg", onUploadSuccess });
    vi.mocked(s3Client.upload)
      .mockRejectedValueOnce(new Error("Offline"))
      .mockResolvedValueOnce({ publicUrl: "new.jpg" });
    await uploader.start(file);
    expect(onUploadSuccess).not.toHaveBeenCalled();
    await uploader.start(file);
    expect(onUploadSuccess).toHaveBeenCalledWith("new.jpg");
    expect(remove).not.toHaveBeenCalled();
  });

  it("detaches a blog cover without deleting the stored image", async () => {
    const onRemove = vi.fn();
    await renderUpload({ value: "posts/cover.jpg", onRemove }).remove();
    expect(onRemove).toHaveBeenCalledOnce();
    expect(remove).not.toHaveBeenCalled();
  });
});
