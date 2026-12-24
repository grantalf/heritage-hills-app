/**
 * Where the board's "Send feedback" button writes to (D-WAVE-01).
 * This must be a role address the association owns, not one person's (D-003).
 * It does not exist yet, so the button says so instead of losing someone's message.
 * tests/demo-guard.test.ts stops a real build that still has none.
 */
export const FEEDBACK_EMAIL: string | undefined = undefined;
