import { z } from "zod";

export const ContentBlockParamSchema = z.union([
  z.string(),
  z.array(
    z.object({
      type: z.literal("text"),
      text: z.string(),
    }),
  ),
]);

export const ToolSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  input_schema: z.record(z.unknown()),
});

export const ToolChoiceSchema = z.union([
  z.object({ type: z.literal("auto") }),
  z.object({ type: z.literal("any") }),
  z.object({ type: z.literal("tool"), name: z.string() }),
]);

export const MessagesCreateRequestSchema = z.object({
  model: z.string(),
  max_tokens: z.number().int().positive(),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: ContentBlockParamSchema,
    }),
  ),
  system: ContentBlockParamSchema.optional(),
  stream: z.boolean().optional(),
  temperature: z.number().min(0).max(2).optional(),
  top_p: z.number().min(0).max(1).optional(),
  stop_sequences: z.array(z.string()).optional(),
  tools: z.array(ToolSchema).optional(),
  tool_choice: ToolChoiceSchema.optional(),
});

export type MessagesCreateRequest = z.infer<typeof MessagesCreateRequestSchema>;

export const TextBlockSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
});

export const ToolUseBlockSchema = z.object({
  type: z.literal("tool_use"),
  id: z.string(),
  name: z.string(),
  input: z.record(z.unknown()),
});

export const MessageResponseSchema = z.object({
  id: z.string().optional(),
  type: z.literal("message").optional(),
  role: z.literal("assistant").optional(),
  model: z.string().optional(),
  stop_reason: z
    .enum([
      "end_turn",
      "max_tokens",
      "stop_sequence",
      "tool_use",
      "pause_turn",
      "refusal",
    ])
    .optional(),
  content: z.array(z.union([TextBlockSchema, ToolUseBlockSchema])).optional(),
  usage: z
    .object({
      input_tokens: z.number().optional(),
      output_tokens: z.number().optional(),
    })
    .optional(),
});

export type MessageResponse = z.infer<typeof MessageResponseSchema>;
