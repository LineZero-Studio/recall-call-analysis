import { z } from "zod";

export const DEFAULT_RECALL_CONSENT_MESSAGE =
  "Linus is recording and transcribing this meeting for internal use. The transcript and analysis may include speaker turns, decisions, tasks, assumptions, claims, and supporting evidence.";

const booleanFromEnv = (defaultValue = false) =>
  z
    .string()
    .optional()
    .transform((value) => (value ? value === "true" : defaultValue));

const numberFromEnv = z
  .string()
  .optional()
  .transform((value) => {
    if (!value) {
      return 1000;
    }
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 1000;
  });

const recallConfigSchema = z.object({
  recallServiceEnabled: booleanFromEnv(),
  recallInternalMode: booleanFromEnv(true),
  recallRegion: z.literal("us-west-2").default("us-west-2"),
  recallApiKey: z.string().optional().default(""),
  recallWorkspaceVerificationSecret: z.string().optional().default(""),
  publicApiBaseUrl: z.string().optional().default(""),
  recallBotName: z.string().min(1).default("Linus"),
  recallConsentMessage: z.string().min(1).default(DEFAULT_RECALL_CONSENT_MESSAGE),
  recallLogRawPayloads: booleanFromEnv(),
  analysisGenerationEnabled: booleanFromEnv(true),
  postgresUrl: z.string().optional().default(""),
  neo4jUri: z.string().min(1).default("bolt://localhost:7687"),
  neo4jUser: z.string().min(1).default("neo4j"),
  neo4jPassword: z.string().optional().default(""),
  workerEnabled: booleanFromEnv(),
  jobPollIntervalMs: numberFromEnv,
});

export type RecallConfig = z.infer<typeof recallConfigSchema>;

export function getRecallConfig(): RecallConfig {
  return recallConfigSchema.parse({
    recallServiceEnabled: process.env.RECALL_SERVICE_ENABLED,
    recallInternalMode: process.env.RECALL_INTERNAL_MODE ?? "true",
    recallRegion: process.env.RECALL_REGION ?? "us-west-2",
    recallApiKey: process.env.RECALL_API_KEY,
    recallWorkspaceVerificationSecret: process.env.RECALL_WORKSPACE_VERIFICATION_SECRET,
    publicApiBaseUrl: process.env.PUBLIC_API_BASE_URL,
    recallBotName: process.env.RECALL_BOT_NAME ?? "Linus",
    recallConsentMessage: process.env.RECALL_CONSENT_MESSAGE ?? DEFAULT_RECALL_CONSENT_MESSAGE,
    recallLogRawPayloads: process.env.RECALL_LOG_RAW_PAYLOADS,
    analysisGenerationEnabled: process.env.ANALYSIS_GENERATION_ENABLED ?? "true",
    postgresUrl: process.env.POSTGRES_URL,
    neo4jUri: process.env.NEO4J_URI ?? "bolt://localhost:7687",
    neo4jUser: process.env.NEO4J_USER ?? "neo4j",
    neo4jPassword: process.env.NEO4J_PASSWORD,
    workerEnabled: process.env.WORKER_ENABLED,
    jobPollIntervalMs: process.env.JOB_POLL_INTERVAL_MS,
  });
}

export function requireRecallServiceEnabled(config = getRecallConfig()): void {
  if (!config.recallServiceEnabled) {
    throw new Error("Recall service is disabled. Set RECALL_SERVICE_ENABLED=true to enable it.");
  }
}

export function getRecallSetupStatus(config = getRecallConfig()) {
  return {
    enabled: config.recallServiceEnabled,
    region: config.recallRegion,
    botName: config.recallBotName,
    hasApiKey: config.recallApiKey.length > 0,
    hasVerificationSecret: config.recallWorkspaceVerificationSecret.length > 0,
    hasPublicBaseUrl: config.publicApiBaseUrl.length > 0,
    hasPostgresUrl: config.postgresUrl.length > 0,
    hasNeo4jPassword: config.neo4jPassword.length > 0,
    workerEnabled: config.workerEnabled,
    analysisGenerationEnabled: config.analysisGenerationEnabled,
  };
}
