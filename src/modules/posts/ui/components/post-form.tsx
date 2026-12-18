"use client";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { usePostEditor } from "../../hooks/use-post-editor";
import type { PostGetOne } from "../../types";
import { PostContentEditor } from "./post-content-editor";
import { PostEditorHeader } from "./post-editor-header";
import { PostPublishing } from "./post-publishing";
import { PostSettingsPanel } from "./post-settings-panel";

interface PostFormProps {
  post?: PostGetOne;
  userId?: string;
}

export const PostForm = ({ post, userId }: PostFormProps) => {
  const {
    form,
    formRef,
    onSubmit,
    onBack,
    navigation,
    recovery,
    isPending,
    publishing,
    setCoverUploading,
    setContentUploading,
  } = usePostEditor(post, userId);
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-6 pb-24 xl:pb-0">
      <AlertDialog open={!!recovery.draft}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore your local draft?</AlertDialogTitle>
            <AlertDialogDescription>
              {recovery.draft?.values.title || "Untitled story"} ·{" "}
              {recovery.draft && new Date(recovery.draft.savedAt).toLocaleString()}.
              Restoring changes only this editor, not the saved story.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => recovery.resolve(false)}>
              Discard local draft
            </Button>
            <AlertDialogAction onClick={() => recovery.resolve(true)}>
              Restore draft
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={navigation.open} onOpenChange={(open) => {
        if (!open) navigation.cancel();
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave the editor?</AlertDialogTitle>
            <AlertDialogDescription>
              Changes haven&apos;t been saved to the server. Leaving may interrupt uploads.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={navigation.leave}>Leave editor</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <PostEditorHeader
        editing={publishing.editing}
        visibility={publishing.visibility}
        disabled={isPending || publishing.isUploading}
        onBack={onBack}
      />
      <Form {...form}>
        <form
          ref={formRef}
          onSubmit={onSubmit}
          className="[&_input]:border-0 [&_input]:bg-[#FAFAFA] [&_input]:shadow-[0_0_0_1px_rgba(0,0,0,0.08)] [&_input]:focus-visible:ring-0 [&_textarea]:border-0 [&_textarea]:bg-[#FAFAFA] [&_textarea]:shadow-[0_0_0_1px_rgba(0,0,0,0.08)] [&_textarea]:focus-visible:ring-0 dark:[&_input]:bg-[#0A0A0A] dark:[&_textarea]:bg-[#0A0A0A]"
        >
          <fieldset
            disabled={isPending}
            className="grid min-w-0 grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"
          >
            <PostContentEditor
              editing={publishing.editing}
              disabled={isPending}
              onUploadStateChange={setContentUploading}
            />
            <aside className="min-w-0 space-y-4 xl:sticky xl:top-20">
              <PostPublishing {...publishing} />
              <PostSettingsPanel
                editing={publishing.editing}
                disabled={isPending}
                onUploadStateChange={setCoverUploading}
              />
            </aside>
          </fieldset>
        </form>
      </Form>
    </div>
  );
};
