import * as z from "zod";
import { generalRules } from "../../common/utils/generalRules";

export const createCommentSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z.array(generalRules.id).optional(),
      postId: generalRules.id,
    })
    .superRefine((arg, ctx) => {
      if (!arg.content && arg.attachments?.length) {
        ctx.addIssue({
          code: "custom",
          message: "content is required",
          path: ["content"],
        });
      }
      if (arg.tags?.length) {
        const uniqueTags = new Set(arg.tags);
        if (uniqueTags.size !== arg.tags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate tags",
            path: ["tags"],
          });
        }
      }
    }),
};
export const createReplyCommentSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z.array(generalRules.id).optional(),
      postId: generalRules.id,
      commentId: generalRules.id.optional(),
    })
    .superRefine((arg, ctx) => {
      if (!arg.content && arg.attachments?.length) {
        ctx.addIssue({
          code: "custom",
          message: "content is required",
          path: ["content"],
        });
      }
      if (arg.tags?.length) {
        const uniqueTags = new Set(arg.tags);
        if (uniqueTags.size !== arg.tags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate tags",
            path: ["tags"],
          });
        }
      }
    }),
};

export const updateCommentSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      tags: z.array(generalRules.id).optional(),
      removeTags: z.array(generalRules.id).optional(),
      removeFiles: z.array(z.string().url()).optional(),
      attachments: z.array(generalRules.file).optional(),
    })
    .superRefine((arg, ctx) => {
      if (
        !arg.content &&
        !arg.attachments?.length &&
        !arg.tags?.length &&
        !arg.removeTags?.length &&
        !arg.removeFiles?.length
      ) {
        ctx.addIssue({
          code: "custom",
          message: "at least one field is required",
        });
      }

      if (arg.tags?.length) {
        const uniqueTags = new Set(arg.tags);

        if (uniqueTags.size !== arg.tags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate tags",
            path: ["tags"],
          });
        }
      }

      if (arg.removeTags?.length) {
        const uniqueTags = new Set(arg.removeTags);

        if (uniqueTags.size !== arg.removeTags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate removeTags",
            path: ["removeTags"],
          });
        }
      }

      if (arg.removeFiles?.length) {
        const uniqueFiles = new Set(arg.removeFiles);

        if (uniqueFiles.size !== arg.removeFiles.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate removeFiles",
            path: ["removeFiles"],
          });
        }
      }
    }),
};
