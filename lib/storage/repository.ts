import crypto from "node:crypto";
import { createAsyncTranscript, fetchRecallTranscript } from "@/lib/recall/client";
import { statusForRecallEvent } from "@/lib/recall/state-machine";
import type { RecallWebhookPayload } from "@/lib/recall/types";
import type { EnqueueJobInput } from "@/lib/jobs/types";
import { projectMeetingToNeo4j, purgeMeetingFromNeo4j } from "@/lib/storage/neo4j";
import { getPostgresPool, initializePostgres, queryMany, queryOne } from "@/lib/storage/postgres";
import type {
  AnalysisEdgeRow,
  AnalysisEntityRow,
  EvidenceSpanRow,
  JobRow,
  JsonRecord,
  MeetingDetail,
  MeetingRow,
  RecordingRow,
  RecallBotRow,
  SpeakerRow,
  SpeakerTurnRow,
  TranscriptRow,
} from "@/lib/storage/types";

function id(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

function hash(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function json(value: unknown): string {
  return JSON.stringify(value ?? {});
}

export async function createMeeting(input: {
  meetingUrl: string;
  title?: string | null;
}): Promise<MeetingRow> {
  await initializePostgres();
  return (await queryOne<MeetingRow>(
    `INSERT INTO meetings (id, meeting_url, title)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [id("meeting"), input.meetingUrl, input.title ?? null],
  )) as MeetingRow;
}

export async function updateMeetingStatus(
  meetingId: string,
  status: string,
): Promise<MeetingRow | null> {
  await initializePostgres();
  return queryOne<MeetingRow>(
    `UPDATE meetings SET status = $2, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [meetingId, status],
  );
}

export async function createOrUpdateBot(input: {
  meetingId: string;
  recallBotId: string;
  status?: string;
  joinAt?: string | null;
  metadata?: JsonRecord;
}): Promise<RecallBotRow> {
  await initializePostgres();
  return (await queryOne<RecallBotRow>(
    `INSERT INTO recall_bots (id, meeting_id, recall_bot_id, status, join_at, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (recall_bot_id)
     DO UPDATE SET status = EXCLUDED.status, metadata = EXCLUDED.metadata, updated_at = NOW()
     RETURNING *`,
    [id("bot"), input.meetingId, input.recallBotId, input.status ?? "created", input.joinAt ?? null, json(input.metadata)],
  )) as RecallBotRow;
}

export async function persistWebhookEvent(input: {
  eventType: string;
  sourceId: string;
  payload: RecallWebhookPayload;
}): Promise<{ id: string; inserted: boolean }> {
  await initializePostgres();
  const eventId = `webhook_${hash(input.sourceId).slice(0, 32)}`;
  const row = await queryOne<{ id: string; inserted: boolean }>(
    `INSERT INTO webhook_events (id, recall_event_type, recall_event_source_id, payload)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (recall_event_source_id)
     DO UPDATE SET updated_at = webhook_events.updated_at
     RETURNING id, (xmax = 0) AS inserted`,
    [eventId, input.eventType, input.sourceId, json(input.payload)],
  );
  return row ?? { id: eventId, inserted: false };
}

export async function enqueueJob(input: EnqueueJobInput): Promise<JobRow> {
  await initializePostgres();
  return (await queryOne<JobRow>(
    `INSERT INTO jobs (id, type, payload, run_at, max_attempts)
     VALUES ($1, $2, $3::jsonb, $4, $5)
     RETURNING *`,
    [
      id("job"),
      input.type,
      json(input.payload),
      input.runAt?.toISOString() ?? new Date().toISOString(),
      input.maxAttempts ?? 5,
    ],
  )) as JobRow;
}

export async function claimNextJob(workerId: string): Promise<JobRow | null> {
  await initializePostgres();
  const pool = getPostgresPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<JobRow>(
      `SELECT * FROM jobs
       WHERE status = 'pending' AND run_at <= NOW()
       ORDER BY run_at ASC, created_at ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
    );
    const job = result.rows[0];
    if (!job) {
      await client.query("COMMIT");
      return null;
    }
    const updated = await client.query<JobRow>(
      `UPDATE jobs
       SET status = 'running', locked_at = NOW(), locked_by = $2, attempts = attempts + 1, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [job.id, workerId],
    );
    await client.query("COMMIT");
    return updated.rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function completeJob(jobId: string): Promise<void> {
  await queryOne(`UPDATE jobs SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING id`, [
    jobId,
  ]);
}

export async function failJob(job: JobRow, error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message : "Unknown job failure";
  const retry = job.attempts < job.max_attempts;
  await queryOne(
    `UPDATE jobs
     SET status = $2,
         error = $3,
         run_at = CASE WHEN $2 = 'pending' THEN NOW() + INTERVAL '30 seconds' ELSE run_at END,
         locked_at = NULL,
         locked_by = NULL,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [job.id, retry ? "pending" : "failed", message],
  );
}

function stringFromPath(value: unknown, path: string[]): string | null {
  let current = value;
  for (const key of path) {
    if (!current || typeof current !== "object" || !(key in current)) {
      return null;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : null;
}

export function getRecordingIdFromWebhook(payload: RecallWebhookPayload): string | null {
  return (
    stringFromPath(payload, ["data", "recording", "id"]) ??
    stringFromPath(payload, ["data", "data", "recording", "id"])
  );
}

export function getTranscriptIdFromWebhook(payload: RecallWebhookPayload): string | null {
  return (
    stringFromPath(payload, ["data", "transcript", "id"]) ??
    stringFromPath(payload, ["data", "data", "transcript", "id"])
  );
}

export function getBotIdFromWebhook(payload: RecallWebhookPayload): string | null {
  return stringFromPath(payload, ["data", "bot", "id"]) ?? stringFromPath(payload, ["data", "data", "bot", "id"]);
}

export async function findMeetingIdForRecallIds(input: {
  botId?: string | null;
  recordingId?: string | null;
  transcriptId?: string | null;
}): Promise<string | null> {
  if (input.botId) {
    const row = await queryOne<{ meeting_id: string }>(
      `SELECT meeting_id FROM recall_bots WHERE recall_bot_id = $1`,
      [input.botId],
    );
    if (row) return row.meeting_id;
  }
  if (input.recordingId) {
    const row = await queryOne<{ meeting_id: string }>(
      `SELECT meeting_id FROM recordings WHERE recall_recording_id = $1`,
      [input.recordingId],
    );
    if (row) return row.meeting_id;
  }
  if (input.transcriptId) {
    const row = await queryOne<{ meeting_id: string }>(
      `SELECT meeting_id FROM transcripts WHERE recall_transcript_id = $1`,
      [input.transcriptId],
    );
    if (row) return row.meeting_id;
  }
  return null;
}

export async function applyBotEvent(payload: RecallWebhookPayload): Promise<void> {
  const botId = getBotIdFromWebhook(payload);
  if (!botId) return;
  const meetingId = await findMeetingIdForRecallIds({ botId });
  if (!meetingId) return;
  const status = statusForRecallEvent(payload.event);
  if (status) {
    await updateMeetingStatus(meetingId, status);
    await queryOne(
      `UPDATE recall_bots SET status = $2, metadata = $3::jsonb, updated_at = NOW() WHERE recall_bot_id = $1 RETURNING id`,
      [botId, status, json(payload)],
    );
  }
}

export async function upsertRecordingFromWebhook(payload: RecallWebhookPayload): Promise<string | null> {
  const recordingId = getRecordingIdFromWebhook(payload);
  if (!recordingId) return null;
  const botId = getBotIdFromWebhook(payload);
  const meetingId = await findMeetingIdForRecallIds({ botId, recordingId });
  if (!meetingId) return null;
  await queryOne<RecordingRow>(
    `INSERT INTO recordings (id, meeting_id, recall_recording_id, status, metadata)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     ON CONFLICT (recall_recording_id)
     DO UPDATE SET status = EXCLUDED.status, metadata = EXCLUDED.metadata, updated_at = NOW()
     RETURNING *`,
    [id("recording"), meetingId, recordingId, payload.event, json(payload)],
  );
  await updateMeetingStatus(meetingId, payload.event === "recording.done" ? "recording_done" : "recording_failed");
  return meetingId;
}

export async function markTranscriptRequested(meetingId: string, recordingId: string): Promise<void> {
  await updateMeetingStatus(meetingId, "transcript_requested");
  await enqueueJob({ type: "create-async-transcript", payload: { meetingId, recordingId } });
}

export async function storeTranscriptFromRecall(input: {
  meetingId: string;
  transcriptId: string;
  payload: JsonRecord;
  text: string;
  language?: string | null;
}): Promise<TranscriptRow> {
  return (await queryOne<TranscriptRow>(
    `INSERT INTO transcripts (id, meeting_id, recall_transcript_id, status, text, payload, language)
     VALUES ($1, $2, $3, 'done', $4, $5::jsonb, $6)
     ON CONFLICT (recall_transcript_id)
     DO UPDATE SET status = 'done', text = EXCLUDED.text, payload = EXCLUDED.payload, language = EXCLUDED.language, updated_at = NOW()
     RETURNING *`,
    [id("transcript"), input.meetingId, input.transcriptId, input.text, json(input.payload), input.language ?? null],
  )) as TranscriptRow;
}

export async function handleTranscriptDone(payload: RecallWebhookPayload): Promise<void> {
  const transcriptId = getTranscriptIdFromWebhook(payload);
  if (!transcriptId) return;
  const meetingId = await findMeetingIdForRecallIds({ transcriptId, recordingId: getRecordingIdFromWebhook(payload), botId: getBotIdFromWebhook(payload) });
  if (!meetingId) return;
  await updateMeetingStatus(meetingId, "transcript_done");
  await enqueueJob({ type: "process-transcript", payload: { meetingId, transcriptId } });
}

export async function fetchAndStoreTranscript(meetingId: string, transcriptId: string): Promise<void> {
  const transcript = await fetchRecallTranscript(transcriptId);
  const text = extractTranscriptText(transcript);
  await storeTranscriptFromRecall({ meetingId, transcriptId, payload: transcript, text, language: null });
  await enqueueJob({ type: "process-transcript", payload: { meetingId, transcriptId } });
}

export function extractTranscriptText(payload: JsonRecord): string {
  const candidate = payload.transcript ?? payload.text ?? payload.data;
  if (typeof candidate === "string") {
    return candidate;
  }
  return JSON.stringify(candidate ?? payload);
}

export async function createTranscriptJob(meetingId: string, recordingId: string): Promise<void> {
  const response = await createAsyncTranscript(recordingId);
  const transcriptId = typeof response.id === "string" ? response.id : null;
  if (transcriptId) {
    await queryOne<TranscriptRow>(
      `INSERT INTO transcripts (id, meeting_id, recall_transcript_id, status, payload)
       VALUES ($1, $2, $3, 'requested', $4::jsonb)
       ON CONFLICT (recall_transcript_id)
       DO UPDATE SET status = 'requested', payload = EXCLUDED.payload, updated_at = NOW()
       RETURNING *`,
      [id("transcript"), meetingId, transcriptId, json(response)],
    );
  }
}

export async function upsertSpeaker(input: {
  meetingId: string;
  recallParticipantId?: string | null;
  name?: string | null;
  email?: string | null;
  metadata?: JsonRecord;
}): Promise<SpeakerRow> {
  const speakerId = `speaker_${hash(`${input.meetingId}:${input.recallParticipantId ?? input.name ?? "unknown"}:${input.email ?? ""}`).slice(0, 32)}`;
  return (await queryOne<SpeakerRow>(
    `INSERT INTO speakers (id, meeting_id, recall_participant_id, name, email, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (id)
     DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, metadata = EXCLUDED.metadata, updated_at = NOW()
     RETURNING *`,
    [speakerId, input.meetingId, input.recallParticipantId ?? null, input.name ?? null, input.email ?? null, json(input.metadata)],
  )) as SpeakerRow;
}

export async function upsertSpeakerTurn(input: {
  meetingId: string;
  speakerId?: string | null;
  startTime?: number | null;
  endTime?: number | null;
  text: string;
  ordinal: number;
  sourcePayload?: JsonRecord;
}): Promise<SpeakerTurnRow> {
  const turnId = `turn_${hash(`${input.meetingId}:${input.ordinal}:${input.text}`).slice(0, 32)}`;
  return (await queryOne<SpeakerTurnRow>(
    `INSERT INTO speaker_turns (id, meeting_id, speaker_id, start_time, end_time, text, ordinal, source_payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
     ON CONFLICT (meeting_id, ordinal)
     DO UPDATE SET speaker_id = EXCLUDED.speaker_id, start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time, text = EXCLUDED.text, source_payload = EXCLUDED.source_payload, updated_at = NOW()
     RETURNING *`,
    [turnId, input.meetingId, input.speakerId ?? null, input.startTime ?? null, input.endTime ?? null, input.text, input.ordinal, json(input.sourcePayload)],
  )) as SpeakerTurnRow;
}

export async function upsertEvidenceSpan(input: {
  meetingId: string;
  speakerTurnId?: string | null;
  startTime?: number | null;
  endTime?: number | null;
  quote: string;
}): Promise<EvidenceSpanRow> {
  const evidenceId = `evidence_${hash(`${input.meetingId}:${input.speakerTurnId ?? "meeting"}:${input.quote}`).slice(0, 32)}`;
  return (await queryOne<EvidenceSpanRow>(
    `INSERT INTO evidence_spans (id, meeting_id, speaker_turn_id, start_time, end_time, quote, text_hash)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id)
     DO UPDATE SET quote = EXCLUDED.quote, updated_at = NOW()
     RETURNING *`,
    [evidenceId, input.meetingId, input.speakerTurnId ?? null, input.startTime ?? null, input.endTime ?? null, input.quote, hash(input.quote)],
  )) as EvidenceSpanRow;
}

export async function upsertAnalysisEntity(input: {
  meetingId: string;
  type: string;
  title: string;
  summary: string;
  status?: string;
  confidence?: number | null;
  payload?: JsonRecord;
}): Promise<AnalysisEntityRow> {
  const entityId = `analysis_${hash(`${input.meetingId}:${input.type}:${input.title}:${input.summary}`).slice(0, 32)}`;
  return (await queryOne<AnalysisEntityRow>(
    `INSERT INTO analysis_entities (id, meeting_id, type, title, summary, status, confidence, payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)
     ON CONFLICT (id)
     DO UPDATE SET title = EXCLUDED.title, summary = EXCLUDED.summary, status = EXCLUDED.status, confidence = EXCLUDED.confidence, payload = EXCLUDED.payload, updated_at = NOW()
     RETURNING *`,
    [entityId, input.meetingId, input.type, input.title, input.summary, input.status ?? "extracted", input.confidence ?? null, json(input.payload)],
  )) as AnalysisEntityRow;
}

export async function upsertAnalysisEdge(input: {
  meetingId: string;
  fromId: string;
  toId: string;
  type: string;
  confidence?: number | null;
  payload?: JsonRecord;
}): Promise<AnalysisEdgeRow> {
  const edgeId = `edge_${hash(`${input.meetingId}:${input.fromId}:${input.toId}:${input.type}`).slice(0, 32)}`;
  return (await queryOne<AnalysisEdgeRow>(
    `INSERT INTO analysis_edges (id, meeting_id, from_id, to_id, type, confidence, payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
     ON CONFLICT (meeting_id, from_id, to_id, type)
     DO UPDATE SET confidence = EXCLUDED.confidence, payload = EXCLUDED.payload, updated_at = NOW()
     RETURNING *`,
    [edgeId, input.meetingId, input.fromId, input.toId, input.type, input.confidence ?? null, json(input.payload)],
  )) as AnalysisEdgeRow;
}

export async function listMeetings(): Promise<MeetingRow[]> {
  await initializePostgres();
  return queryMany<MeetingRow>(`SELECT * FROM meetings ORDER BY created_at DESC LIMIT 100`);
}

export async function getMeetingDetail(meetingId: string): Promise<MeetingDetail | null> {
  await initializePostgres();
  const meeting = await queryOne<MeetingRow>(`SELECT * FROM meetings WHERE id = $1`, [meetingId]);
  if (!meeting) return null;
  const [bot, recording, transcript, speakers, speakerTurns, analysisEntities, evidenceSpans, analysisEdges] =
    await Promise.all([
      queryOne<RecallBotRow>(`SELECT * FROM recall_bots WHERE meeting_id = $1 ORDER BY created_at DESC LIMIT 1`, [meetingId]),
      queryOne<RecordingRow>(`SELECT * FROM recordings WHERE meeting_id = $1 ORDER BY created_at DESC LIMIT 1`, [meetingId]),
      queryOne<TranscriptRow>(`SELECT * FROM transcripts WHERE meeting_id = $1 ORDER BY created_at DESC LIMIT 1`, [meetingId]),
      queryMany<SpeakerRow>(`SELECT * FROM speakers WHERE meeting_id = $1 ORDER BY name NULLS LAST`, [meetingId]),
      queryMany<SpeakerTurnRow>(`SELECT * FROM speaker_turns WHERE meeting_id = $1 ORDER BY ordinal`, [meetingId]),
      queryMany<AnalysisEntityRow>(`SELECT * FROM analysis_entities WHERE meeting_id = $1 ORDER BY type, created_at`, [meetingId]),
      queryMany<EvidenceSpanRow>(`SELECT * FROM evidence_spans WHERE meeting_id = $1 ORDER BY created_at`, [meetingId]),
      queryMany<AnalysisEdgeRow>(`SELECT * FROM analysis_edges WHERE meeting_id = $1 ORDER BY created_at`, [meetingId]),
    ]);
  return { meeting, bot, recording, transcript, speakers, speakerTurns, analysisEntities, evidenceSpans, analysisEdges };
}

export async function syncMeetingToNeo4j(meetingId: string): Promise<void> {
  const detail = await getMeetingDetail(meetingId);
  if (!detail) {
    throw new Error(`Meeting not found: ${meetingId}`);
  }
  await projectMeetingToNeo4j(detail);
}

export async function purgeMeeting(meetingId: string): Promise<void> {
  await initializePostgres();
  await purgeMeetingFromNeo4j(meetingId).catch(() => undefined);
  await queryOne(`DELETE FROM meetings WHERE id = $1 RETURNING id`, [meetingId]);
}
