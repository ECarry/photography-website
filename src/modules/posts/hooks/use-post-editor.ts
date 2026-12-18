import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";
import { postFormSchema, type PostFormValues } from "../schemas";
import type { PostGetOne } from "../types";
import { useUnsavedChanges } from "./use-unsaved-changes";
import { usePostDraft } from "./use-post-draft";

function getFormValues(post?: PostGetOne): PostFormValues {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    content: post?.content ?? "",
    visibility: post?.visibility ?? "private",
    coverImage: post?.coverImage ?? "",
    tags: post?.tags ?? [],
    description: post?.description ?? "",
  };
}

export function usePostEditor(post?: PostGetOne, userId?: string) {
  const trpc = useTRPC();
  const client = useQueryClient();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [contentUploading, setContentUploading] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: getFormValues(post),
  });
  const visibility = useWatch({ control: form.control, name: "visibility" });
  const { isDirty } = form.formState;
  const isUploading = coverUploading || contentUploading;
  const navigation = useUnsavedChanges(isDirty || isUploading);
  const recovery = usePostDraft(form, userId, post?.id);

  async function onSuccess(saved: PostGetOne) {
    form.reset(getFormValues(saved));
    recovery.clear();
    setHasSaved(true);
    toast.success(
      post ? "Post updated successfully" : "Post created successfully",
    );
    client.setQueryData(
      trpc.posts.getOne.queryKey({ slug: saved.slug }),
      saved,
    );
    await Promise.all([
      client.invalidateQueries(trpc.posts.getMany.queryFilter()),
      client.invalidateQueries(trpc.blog.getMany.queryFilter()),
      client.invalidateQueries(trpc.blog.getOne.queryFilter()),
    ]);
    if (post?.slug !== saved.slug)
      router.replace(`/dashboard/posts/${saved.slug}`);
  }

  function onError(error: { message: string }) {
    toast.error(post ? "Failed to update post" : "Failed to create post", {
      description: error.message,
    });
  }

  const create = useMutation(
    trpc.posts.create.mutationOptions({ onSuccess, onError }),
  );
  const update = useMutation(
    trpc.posts.update.mutationOptions({ onSuccess, onError }),
  );
  const isPending = create.isPending || update.isPending;
  const busy = isPending || isUploading;

  useEffect(() => {
    function save(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s")
        return;
      event.preventDefault();
      if (!busy && !event.repeat && !recovery.draft && !navigation.open)
        formRef.current?.requestSubmit();
    }
    window.addEventListener("keydown", save);
    return () => window.removeEventListener("keydown", save);
  }, [busy, recovery.draft, navigation.open]);

  const onSubmit = form.handleSubmit((values) => {
    if (busy || recovery.draft || navigation.open) return;
    if (post) update.mutate({ ...values, id: post.id });
    else create.mutate(values);
  });

  function onBack() {
    if (!busy) navigation.back();
  }

  return {
    form,
    formRef,
    onSubmit,
    onBack,
    navigation,
    recovery,
    setCoverUploading,
    setContentUploading,
    isPending,
    publishing: {
      editing: !!post,
      visibility,
      isDirty,
      hasSaved,
      isPending,
      isUploading,
    },
  };
}
