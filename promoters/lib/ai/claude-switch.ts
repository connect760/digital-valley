// Claude (a paid API) is used only when switched on explicitly with PROMOTERS_CLAUDE=on.
// The app runs inside the main Digital Valley project, which already has an ANTHROPIC_API_KEY for other features,
// so the key alone must not start paid usage. Without it the free built-in coach answers.
export const claudeKey = () => (process.env.PROMOTERS_CLAUDE === 'on' ? process.env.ANTHROPIC_API_KEY || '' : '');
