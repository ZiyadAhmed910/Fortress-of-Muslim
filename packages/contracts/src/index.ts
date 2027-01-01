import { z } from 'zod';

export const API_VERSION = 'v1' as const;
export const PLATFORM_NAME = 'Fortress Platform' as const;
export const PLATFORM_VERSION = '0.51.0' as const;
export const CURRENT_DATASET_ID = 'dataset.hisn.legacy.2026-07-11-v2' as const;

export const contentSegmentSchema = z.object({
  kind: z.enum(['arabic', 'transliteration', 'translation', 'comment']),
  text: z.string(),
  // What a comment of a dua is. The Arabic of one is the comment after it, with the same piece.
  piece: z.enum(['context', 'heading', 'count', 'note', 'virtue', 'link']).optional(),
  language: z.string().optional(),
  label: z.string().optional(),
  times: z.number().int().positive().optional(),
  link: z.string().optional(),
});

export const editorialWorkflowStateSchema = z.enum([
  'pending_review',
  'changes_requested',
  'verified',
]);

export const recordVerificationStatusSchema = z.enum(['unverified', 'verified']);

// What kind of reading a dua record is. Hisn al-Muslim is not only supplications: some readings
// frame the words in a narration, some say what to do with no fixed words, some describe a merit.
// Consumers should not offer instruction or virtue readings as something to recite.
export const readingRoleSchema = z.enum(['supplication', 'framed', 'instruction', 'virtue']);

export const duaSummarySchema = z.object({
  id: z.string(),
  legacyId: z.string(),
  sequence: z.number().int().positive(),
  title: z.string(),
  readingRole: readingRoleSchema,
  partCount: z.number().int().nonnegative(),
  verificationStatus: recordVerificationStatusSchema,
  workflowState: editorialWorkflowStateSchema,
  verifiedBy: z.string().nullable(),
  verifiedAt: z.string().nullable(),
  revisionNumber: z.number().int().positive(),
  publishedAt: z.string().nullable(),
  canonicalUrl: z.string().url(),
});

export const duaSchema = duaSummarySchema.extend({
  parts: z.array(z.array(contentSegmentSchema)),
});

export const duaPartSchema = z.object({
  duaId: z.string(),
  verificationStatus: recordVerificationStatusSchema,
  workflowState: editorialWorkflowStateSchema,
  verifiedBy: z.string().nullable(),
  verifiedAt: z.string().nullable(),
  position: z.number().int().positive(),
  segmentCount: z.number().int().nonnegative(),
  segments: z.array(contentSegmentSchema),
});

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
});

export const searchSchema = paginationSchema.extend({
  q: z.string().trim().min(2).max(200),
});

// Quran search returns whole ayahs rather than a page of records, so it takes a plain limit instead
// of the cursor pagination the record endpoints use -- there is nothing to page through when the
// reranker has already cut the list to what actually answers the query.
export const quranSearchSchema = z.object({
  q: z.string().trim().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const partPositionSchema = z.coerce.number().int().positive();

export const contentTypeSchema = z.enum(['dua', 'hadith']);

export const collectionSummarySchema = z.object({
  id: z.string(),
  slug: z.string(),
  contentType: contentTypeSchema,
  title: z.string(),
  titleArabic: z.string().nullable(),
  recordCount: z.number().int().nonnegative(),
  bookCount: z.number().int().nonnegative(),
  chapterCount: z.number().int().nonnegative(),
  verificationStatus: z.enum(['pending', 'verified', 'rejected', 'deprecated']),
});

export const hadithSummarySchema = z.object({
  id: z.string(),
  sequence: z.number().int().positive(),
  displayNumber: z.string(),
  title: z.string(),
  collection: z.object({ slug: z.string(), title: z.string() }),
  book: z.object({ number: z.string().nullable(), title: z.string() }).nullable(),
  chapter: z.object({ number: z.string().nullable(), title: z.string() }).nullable(),
  narrator: z.string().nullable(),
  grade: z.object({ value: z.string(), authority: z.string().nullable() }).nullable(),
  verificationStatus: recordVerificationStatusSchema,
  workflowState: editorialWorkflowStateSchema,
  verifiedBy: z.string().nullable(),
  verifiedAt: z.string().nullable(),
  revisionNumber: z.number().int().positive(),
  publishedAt: z.string().nullable(),
  canonicalUrl: z.string().url(),
});

export const hadithSchema = hadithSummarySchema.extend({
  segments: z.array(contentSegmentSchema),
  references: z.array(z.object({
    type: z.string(),
    locator: z.string(),
  })),
});

export const hadithListSchema = paginationSchema.extend({
  collection: z.string().trim().min(1).max(80).optional(),
});

export const hadithSearchSchema = hadithListSchema.extend({
  q: z.string().trim().min(2).max(200),
});

// Wider than contentTypeSchema: "quran" is not a kind of stored record, it means answer from
// verses instead. Ask resolves it before any repository call.
export const askFiltersSchema = z.object({
  contentType: z.enum(['dua', 'hadith', 'quran']).optional(),
  collection: z.string().trim().min(1).max(80).optional(),
});

// Earlier turns of the same conversation, oldest first. They exist to make a follow-up
// ("what about returning?") into something retrievable, and for nothing else: history is used to
// rewrite the query and is never handed to the model as material it may quote or cite. Capped
// because an unbounded history is an unbounded prompt, and because four turns back is already
// further than a follow-up usually reaches.
export const askTurnSchema = z.object({
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().max(2_000),
});

export const askQuestionSchema = z.object({
  question: z.string().trim().min(5).max(500),
  filters: askFiltersSchema.optional(),
  history: z.array(askTurnSchema).max(4).optional(),
});

export const vectorIndexBatchSchema = z.object({
  cursor: z.coerce.number().int().nonnegative().default(0),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});

export type ContentSegment = z.infer<typeof contentSegmentSchema>;
export type ReadingRole = z.infer<typeof readingRoleSchema>;
export type DuaSummary = z.infer<typeof duaSummarySchema>;
export type Dua = z.infer<typeof duaSchema>;
export type DuaPart = z.infer<typeof duaPartSchema>;
export type Pagination = z.infer<typeof paginationSchema>;
export type ContentType = z.infer<typeof contentTypeSchema>;
export type CollectionSummary = z.infer<typeof collectionSummarySchema>;
export type HadithSummary = z.infer<typeof hadithSummarySchema>;
export type Hadith = z.infer<typeof hadithSchema>;
export type AskFilters = z.infer<typeof askFiltersSchema>;
export type AskQuestion = z.infer<typeof askQuestionSchema>;
