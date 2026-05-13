import { extractPostMeetingAnalysis } from "@/lib/call-analysis/extraction";
import { normalizeSpeakerTurns } from "@/lib/call-analysis/speaker-turns";
import { extractedAnalysisSchema } from "@/lib/call-analysis/validate";
import type { JobRow } from "@/lib/storage/types";
import {
  applyBotEvent,
  createTranscriptJob,
  enqueueJob,
  fetchAndStoreTranscript,
  getMeetingDetail,
  getRecordingIdFromWebhook,
  handleTranscriptDone,
  markTranscriptRequested,
  purgeMeeting,
  syncMeetingToNeo4j,
  upsertAnalysisEdge,
  upsertAnalysisEntity,
  upsertEvidenceSpan,
  upsertRecordingFromWebhook,
  upsertSpeaker,
  upsertSpeakerTurn,
} from "@/lib/storage/repository";

export async function handleJob(job: JobRow): Promise<void> {
  switch (job.type) {
    case "handle-bot-event":
      await applyBotEvent(job.payload as never);
      return;
    case "handle-recording-done": {
      const meetingId = await upsertRecordingFromWebhook(job.payload as never);
      const recordingId = getRecordingIdFromWebhook(job.payload as never);
      if (meetingId && recordingId) {
        await markTranscriptRequested(meetingId, recordingId);
      }
      return;
    }
    case "create-async-transcript":
      await createTranscriptJob(String(job.payload.meetingId), String(job.payload.recordingId));
      return;
    case "handle-recording-failed":
      await upsertRecordingFromWebhook(job.payload as never);
      return;
    case "handle-transcript-done":
      await handleTranscriptDone(job.payload as never);
      return;
    case "handle-transcript-failed":
      return;
    case "process-transcript":
      await processTranscriptJob(String(job.payload.meetingId), String(job.payload.transcriptId));
      return;
    case "extract-analysis":
      await extractAnalysisJob(String(job.payload.meetingId));
      return;
    case "sync-neo4j-meeting":
      await syncMeetingToNeo4j(String(job.payload.meetingId));
      return;
    case "purge-meeting":
      await purgeMeeting(String(job.payload.meetingId));
      return;
    default:
      throw new Error(`Unknown job type: ${job.type}`);
  }
}

async function processTranscriptJob(meetingId: string, transcriptId: string): Promise<void> {
  const detail = await getMeetingDetail(meetingId);
  if (!detail?.transcript || detail.transcript.status !== "done") {
    await fetchAndStoreTranscript(meetingId, transcriptId);
    return;
  }
  const turns = normalizeSpeakerTurns(detail.transcript.payload);
  for (const turn of turns) {
    const speaker = await upsertSpeaker({ meetingId, ...turn.speaker });
    const row = await upsertSpeakerTurn({
      meetingId,
      speakerId: speaker.id,
      startTime: turn.startTime,
      endTime: turn.endTime,
      text: turn.text,
      ordinal: turn.ordinal,
      sourcePayload: turn.sourcePayload,
    });
    await upsertEvidenceSpan({
      meetingId,
      speakerTurnId: row.id,
      startTime: row.start_time,
      endTime: row.end_time,
      quote: row.text,
    });
  }
  await enqueueJob({ type: "extract-analysis", payload: { meetingId } });
}

async function extractAnalysisJob(meetingId: string): Promise<void> {
  const detail = await getMeetingDetail(meetingId);
  if (!detail) {
    throw new Error(`Meeting not found: ${meetingId}`);
  }
  const turns = detail.speakerTurns.map((turn) => ({
    speaker: {
      name: detail.speakers.find((speaker) => speaker.id === turn.speaker_id)?.name ?? "Unknown speaker",
    },
    startTime: turn.start_time,
    endTime: turn.end_time,
    text: turn.text,
    ordinal: turn.ordinal,
    sourcePayload: turn.source_payload,
  }));
  const analysis = extractedAnalysisSchema.parse(extractPostMeetingAnalysis(turns));
  for (const entity of analysis.entities) {
    const row = await upsertAnalysisEntity({ meetingId, ...entity });
    if (typeof entity.evidenceTurnOrdinal === "number") {
      const evidence = detail.evidenceSpans.find((span) => {
        const turn = detail.speakerTurns.find((candidate) => candidate.id === span.speaker_turn_id);
        return turn?.ordinal === entity.evidenceTurnOrdinal;
      });
      if (evidence) {
        await upsertAnalysisEdge({
          meetingId,
          fromId: row.id,
          toId: evidence.id,
          type: "SUPPORTED_BY",
          confidence: entity.confidence ?? null,
        });
      }
    }
  }
  await enqueueJob({ type: "sync-neo4j-meeting", payload: { meetingId } });
}
