import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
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
import { remainingEdits } from "../lib/post-save";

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
  // A background refetch must not advance the version of the form being edited.
  const [base, setBase] = useState(post);
  const saving = useRef(false);
  const [redirecting, startTransition] = useTransition();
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

  function onSuccess(saved: PostGetOne, snapshot: PostFormValues) {
    client.setQueryData(
      trpc.posts.getOne.queryKey({ slug: saved.slug }),
      saved,
    );
    void Promise.all([
      client.invalidateQueries(trpc.posts.getMany.queryFilter()),
      client.invalidateQueries(trpc.blog.getMany.queryFilter()),
      client.invalidateQueries(trpc.blog.getOne.queryFilter()),
    ]);
    if (!formRef.current) return;

    const values = getFormValues(saved);
    const edits = remainingEdits(snapshot, form.getValues(), values);
    recovery.acceptSave(values, base ? undefined : saved.id, edits);
    setBase(saved);
    setHasSaved(true);
    if (edits) {
      toast.info("Story saved. Newer edits are still unsaved.");
      return;
    }
    toast.success(base ? "Post updated successfully" : "Post created successfully");
    if (post?.slug !== saved.slug) {
      startTransition(() => router.replace(`/dashboard/posts/${saved.slug}`));
    }
  }

  const create = useMutation(trpc.posts.create.mutationOptions());
  const update = useMutation(trpc.posts.update.mutationOptions());
  const isPending = create.isPending || update.isPending || redirecting;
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const snapshot = structuredClone(form.getValues());
    return form.handleSubmit(async (values) => {
      if (busy || saving.current || recovery.draft || navigation.open) return;
      saving.current = true;
      let saved: PostGetOne;
      try {
        saved = base
          ? await update.mutateAsync({
              ...values,
              id: base.id,
              expectedUpdatedAt: base.updatedAt,
            })
          : await create.mutateAsync(values);
      } catch (error) {
        toast.error(base ? "Failed to update post" : "Failed to create post", {
          description: error instanceof Error ? error.message : undefined,
        });
        return;
      } finally {
        saving.current = false;
      }
      onSuccess(saved, snapshot);
    })(event);
  }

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
      editing: !!base,
      visibility,
      isDirty,
      hasSaved,
      isPending,
      isUploading,
    },
  };
}
