"use client";

import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { useMutation } from "@tanstack/react-query";
import { useConfirm } from "@/hooks/use-confirm";
import { useRefreshPhotoQueries } from "../../hooks/use-refresh-photo-queries";

interface DeletePhotoButtonProps {
  photoId: string;
  photoTitle: string;
}

export function useDeletePhoto({
  photoId,
  photoTitle,
}: DeletePhotoButtonProps) {
  const trpc = useTRPC();
  const refresh = useRefreshPhotoQueries();

  const [ConfirmDialog, confirm] = useConfirm(
    "Delete Photo",
    `Are you sure you want to delete "${photoTitle}"? This action cannot be undone. The photo will be permanently deleted.`
  );

  const deletePhoto = useMutation(
    trpc.photos.remove.mutationOptions({
      onSuccess: async () => {
        await refresh();
        toast.success("Photo deleted successfully");
      },
      onError: (error) => {
        toast.error(error.message || "Failed to delete photo");
      },
    }),
  );

  const handleDelete = async () => {
    const ok = await confirm();

    if (!ok) return;

    deletePhoto.mutate({ id: photoId });
  };

  return { ConfirmDialog, handleDelete, pending: deletePhoto.isPending };
}

export function DeletePhotoButton(props: DeletePhotoButtonProps) {
  const { ConfirmDialog, handleDelete, pending } = useDeletePhoto(props);
  return (
    <>
      <ConfirmDialog />
      <Button
        variant="ghost"
        disabled={pending}
        size="icon"
        onClick={(e) => {
          e.stopPropagation();
          handleDelete();
        }}
        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
        title="Delete photo"
      >
        <Trash2 className="size-4" />
      </Button>
    </>
  );
}
