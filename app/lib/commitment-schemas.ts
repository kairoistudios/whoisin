import { z } from "zod";

const optionalDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Dates must be YYYY-MM-DD.")
  .optional()
  .or(z.literal(""));

export const existingContractCheckSchema = z
  .object({
    method: z.enum(["upload", "questionnaire"]),
    hasExistingContract: z.enum(["true", "false"]),
    existingContractEndDate: optionalDate,
    answersJson: z.string().trim().max(4000).optional(),
    uploadR2Key: z.string().trim().max(240).optional(),
    uploadSha256: z
      .string()
      .trim()
      .regex(/^[a-f0-9]{64}$/i, "sha256 must be a 64-character hex digest.")
      .optional()
      .or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (value.method === "upload") {
      if (!value.uploadR2Key) {
        ctx.addIssue({
          code: "custom",
          message: "Upload checks need an upload key.",
          path: ["uploadR2Key"],
        });
      }
      if (!value.uploadSha256) {
        ctx.addIssue({
          code: "custom",
          message: "Upload checks need a SHA-256 digest.",
          path: ["uploadSha256"],
        });
      }
    }
  });

export const createCommitmentSchema = z.object({
  kind: z.enum(["soft", "hard"]),
  existingContractCheckId: z.string().trim().min(1),
  targetTierId: z.string().trim().optional(),
  startDate: optionalDate,
});

export const commitmentIdSchema = z.object({
  commitmentId: z.string().trim().min(1),
});
