import { asUntrusted, sanitizeAgentText } from './sanitize.js';
import { validateInput } from './validate-input.js';

// Slide 31 imports `client` from '@webmcp/runtime'; that package does not
// exist on npm, so `client` is the second argument of execute instead.
export const READ_LIMIT_PER_MINUTE = 100;
export const DRAFT_TEXT_MAX = 400;
export const OUTCOMES = ['lift-ban', 'reduce-ban', 'review'];

const REEL_ID = { type: 'string', pattern: '^[0-9a-f]{24}$' };
const REEL_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['reelId'],
  properties: { reelId: REEL_ID },
};
const DRAFT_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['reelId', 'verifiedData'],
  properties: {
    reelId: REEL_ID,
    verifiedData: {
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'outcome'],
      properties: {
        summary: { type: 'string', minLength: 1, maxLength: 500 },
        outcome: { type: 'string', enum: OUTCOMES },
      },
    },
  },
};

// Sliding one-minute window shared by the read-only tools.
export function createRateLimiter(limit, windowMs, now = Date.now) {
  let calls = [];
  return () => {
    const t = now();
    calls = calls.filter((at) => t - at < windowMs);
    if (calls.length >= limit) return false;
    calls.push(t);
    return true;
  };
}

function assertValid(schema, input) {
  const result = validateInput(schema, input);
  if (!result.ok) throw new Error(`Invalid input: ${result.errors.join('; ')}`);
}

export function createCopilotTools({ dispatch, api }) {
  const allowRead = createRateLimiter(READ_LIMIT_PER_MINUTE, 60_000);
  const readTool = (name, description, load) => ({
    name,
    description,
    inputSchema: REEL_INPUT,
    readOnlyHint: true,
    execute: async (input) => {
      assertValid(REEL_INPUT, input);
      if (!allowRead()) {
        throw new Error(
          `Rate limit: at most ${READ_LIMIT_PER_MINUTE} read calls per minute`
        );
      }
      return asUntrusted(await load(input.reelId));
    },
  });

  return [
    readTool(
      'queryEvidenceTelemetry',
      'Inspects fps stability, vertical recoil angle and desync of a reel',
      api.fetchTelemetry
    ),
    readTool(
      'compareBanTimeline',
      'Compares the anti-cheat ban log with the handcam recording time',
      api.fetchBanTimeline
    ),
    {
      name: 'draftCommunityAppeal',
      description:
        'Stages a community appeal draft for the signed-in human to review ' +
        'and send; never posts by itself',
      inputSchema: DRAFT_INPUT,
      readOnlyHint: false,
      execute: async (input, client) => {
        assertValid(DRAFT_INPUT, input);
        const text = sanitizeAgentText(
          input.verifiedData.summary,
          DRAFT_TEXT_MAX
        );
        if (!text) throw new Error('Invalid input: summary is empty');
        // Strict consent gate prior to staging (slide 31).
        const confirmed = await client.requestUserInteraction({
          reason: `Generate & stage community appeal for reel ${input.reelId}`,
        });
        if (!confirmed) throw new Error('Action canceled by user');
        dispatch({
          type: 'STAGE_APPEAL_DRAFT',
          draft: {
            reelId: input.reelId,
            outcome: input.verifiedData.outcome,
            text,
          },
        });
        return { staged: true };
      },
    },
  ];
}
