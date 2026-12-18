import { PostForm } from "../components/post-form";
import { getSession } from "@/modules/auth/lib/get-session";

export const NewPostView = async () => {
  const session = await getSession();
  return (
    <main className="min-h-full bg-[#FAFAFA] px-4 py-6 dark:bg-[#0A0A0A] md:px-6 md:py-8 xl:px-8">
      <PostForm userId={session?.user.id} />
    </main>
  );
};
