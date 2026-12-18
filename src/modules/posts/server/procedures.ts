import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { and, count, desc, eq, ilike, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
} from "@/constants";
import { posts, postsInsertSchema, postsUpdateSchema } from "@/db/schema";
import { escapeLike } from "@/lib/escape-like";
import { revalidatePath } from "next/cache";
import { readBatch } from "@/db/read-batch";

/** Expire the ISR cache for the public blog pages. */
function revalidateBlogPages() {
  revalidatePath("/blog");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  if ("code" in error && error.code === "23505") return true;

  return "cause" in error && isUniqueViolation(error.cause);
}

export const postsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(postsInsertSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const [newPost] = await ctx.db.insert(posts).values(input).returning();

        revalidateBlogPages();

        return newPost;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Post with this slug already exists",
          });
        }

        throw error;
      }
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .delete(posts)
        .where(eq(posts.id, input.id))
        .returning();

      if (!data) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Post not found",
        });
      }

      revalidateBlogPages();

      return data;
    }),
  update: protectedProcedure
    .input(postsUpdateSchema.omit({ createdAt: true, updatedAt: true }).extend({
      id: z.uuid(),
      expectedUpdatedAt: z.date(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, expectedUpdatedAt, ...changes } = input;

      try {
        const [updatedPost] = await ctx.db
          .update(posts)
          .set({
            ...changes,
            // JS dates have millisecond precision. Always advance the version,
            // even for two writes within the same millisecond.
            updatedAt: sql`greatest(clock_timestamp() at time zone 'UTC',
              ${posts.updatedAt} + interval '1 millisecond')`,
          })
          .where(and(
            eq(posts.id, id),
            sql`date_trunc('milliseconds', ${posts.updatedAt}) = ${expectedUpdatedAt.toISOString()}::timestamp`,
          ))
          .returning();

        if (!updatedPost) {
          const [existing] = await ctx.db
            .select({ id: posts.id })
            .from(posts)
            .where(eq(posts.id, id));
          if (existing) {
            throw new TRPCError({
              code: "CONFLICT",
              message: "This story changed elsewhere. Review the latest version before saving again.",
            });
          }
          throw new TRPCError({ code: "NOT_FOUND" });
        }

        revalidateBlogPages();

        return updatedPost;
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Post with this slug already exists",
          });
        }

        throw error;
      }
    }),
  getOne: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const [data] = await ctx.db
        .select()
        .from(posts)
        .where(eq(posts.slug, input.slug));

      if (!data) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Post not found",
        });
      }

      return data;
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().default(DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(MIN_PAGE_SIZE)
          .max(MAX_PAGE_SIZE)
          .default(DEFAULT_PAGE_SIZE),
        search: z.string().nullish(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { page, pageSize, search } = input;

      const where = search
        ? ilike(posts.title, `%${escapeLike(search)}%`)
        : undefined;
      const dataQuery = ctx.db
        .select()
        .from(posts)
        .where(where)
        .orderBy(desc(posts.createdAt), desc(posts.id))
        .limit(pageSize)
        .offset((page - 1) * pageSize);

      const countQuery = ctx.db
        .select({
          count: count(),
        })
        .from(posts)
        .where(where);
      const [data, [total]] = await readBatch(ctx.db, [
        dataQuery,
        countQuery,
      ]);

      const totalPages = Math.ceil(total.count / pageSize);

      return {
        items: data,
        total: total.count,
        totalPages,
      };
    }),
});
