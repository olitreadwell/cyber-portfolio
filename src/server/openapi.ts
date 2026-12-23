import { createDocument } from 'zod-openapi';
import { z } from 'zod';
import type { Simplify } from 'type-fest';
import { helloQuerySchema } from '@/server/hello-schema';
import { contactFormSchema } from '@/server/contact-schema';
import { feedbackFormSchema } from '@/server/feedback-schema';

/**
 * Error envelope shared by every route handler.
 * The variants cover the shapes produced by src/lib/errors.ts (validation details) and the route-level guards (rate limit, proof-of-work, and honeypot).
 */
export const errorResponseSchema = z.object({
  error: z.string(),
  details: z.record(z.string(), z.array(z.string())).optional(),
  detail: z.string().optional(),
  challenge: z.string().optional(),
  retryAfter: z.number().optional(),
});

/** Body of a successful GET /api/hello response. */
export const helloResponseSchema = z.object({ message: z.string() });

/** Body of a successful GET /api/challenge response. */
export const challengeResponseSchema = z.object({
  challengeId: z.string(),
  noncePrefix: z.string(),
  difficulty: z.number().int(),
  expiresAt: z.number().int(),
});

/** Body of a successful POST /api/contact response. */
export const contactResponseSchema = z.object({
  ok: z.literal(true),
  delivered: z.enum(['smtp', 'fallback']),
  mailtoUrl: z.string().nullable(),
});

/** Body of a successful POST /api/feedback response. */
export const feedbackResponseSchema = z.object({
  ok: z.literal(true),
  url: z.string().optional(),
  disabled: z.boolean().optional(),
  message: z.string().optional(),
});

/** Body of a successful GET /health response. */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  uptime: z.number(),
});

const jsonContent = (schema: z.ZodType) => ({
  content: { 'application/json': { schema } },
});

/**
 * OpenAPI 3.1 document for the route handlers in this app.
 * The application programming interface (API): routes that other software can call.
 * It is generated from the same schemas that the routes use, so the spec cannot drift.
 * It is served at /api/openapi.json and rendered by the Swagger interface at /docs.
 * Better Auth manages the /api/auth/* surface and documents it in docs/auth.md.
 */
export const openApiDocument: Simplify<ReturnType<typeof createDocument>> = createDocument({
  openapi: '3.1.0',
  info: {
    title: 'Cyber Portfolio API',
    version: '0.1.0',
    description:
      'Public routes of the cyber portfolio app: health, proof-of-work challenge, contact and feedback submission. Form submissions are gated by proof of work, per-client rate limiting, and a honeypot (see docs/contact.md).',
  },
  servers: [{ url: '/' }],
  paths: {
    '/health': {
      get: {
        summary: 'Liveness check',
        description: 'Load balancers and orchestrators poll this endpoint.',
        responses: {
          '200': { description: 'Service is healthy', ...jsonContent(healthResponseSchema) },
        },
      },
    },
    '/api/hello': {
      get: {
        summary: 'Greet a name',
        description:
          'Demonstrates zod validation at the boundary: bad input never reaches business logic.',
        requestParams: { query: helloQuerySchema },
        responses: {
          '200': { description: 'Greeting', ...jsonContent(helloResponseSchema) },
          '400': { description: 'Invalid query', ...jsonContent(errorResponseSchema) },
        },
      },
    },
    '/api/challenge': {
      get: {
        summary: 'Issue a proof-of-work challenge',
        description:
          'Clients solve the challenge (sha256(noncePrefix + nonce) with difficulty leading zero hex digits) before submitting contact or feedback. Challenges expire after 5 minutes and are single-use.',
        responses: {
          '200': { description: 'Challenge to solve', ...jsonContent(challengeResponseSchema) },
        },
      },
    },
    '/api/contact': {
      post: {
        summary: 'Submit a contact message',
        description:
          'Validates the form, gates abuse (proof of work + rate limit + honeypot), then delivers by email or answers with a mailto fallback. See docs/contact.md for the full contract.',
        requestBody: {
          content: { 'application/json': { schema: contactFormSchema } },
        },
        responses: {
          '200': { description: 'Message accepted', ...jsonContent(contactResponseSchema) },
          '400': {
            description: 'Validation, honeypot, or proof-of-work failure',
            ...jsonContent(errorResponseSchema),
          },
          '429': { description: 'Rate limited', ...jsonContent(errorResponseSchema) },
        },
      },
    },
    '/api/feedback': {
      post: {
        summary: 'Submit feedback',
        description:
          'Validates the form, gates abuse, then files a labelled GitHub issue when GH_TOKEN/GH_REPO are configured. Otherwise it answers disabled. See docs/contact.md for the full contract.',
        requestBody: {
          content: { 'application/json': { schema: feedbackFormSchema } },
        },
        responses: {
          '200': { description: 'Feedback accepted', ...jsonContent(feedbackResponseSchema) },
          '400': {
            description: 'Validation, honeypot, or proof-of-work failure',
            ...jsonContent(errorResponseSchema),
          },
          '429': { description: 'Rate limited', ...jsonContent(errorResponseSchema) },
        },
      },
    },
  },
});
