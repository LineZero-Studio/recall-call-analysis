export type JsonRecord = Record<string, unknown>;

export type MeetingStatus =
  | "created"
  | "bot_joining"
  | "bot_in_call"
  | "recording_done"
  | "recording_failed"
  | "transcript_requested"
  | "transcript_done"
  | "transcript_failed"
  | "processing"
  | "analyzed"
  | "failed"
  | "purged";

export type JobStatus = "pending" | "running" | "completed" | "failed";

export type AnalysisEntityType =
  | "turn_summary"
  | "meeting_summary"
  | "assumption"
  | "claim"
  | "decision"
  | "task"
  | "question"
  | "answer"
  | "risk"
  | "artifact";

export type MeetingRow = {
  id: string;
  meeting_url: string;
  title: string | null;
  status: MeetingStatus;
  created_at: string;
  updated_at: string;
  purged_at: string | null;
};

export type RecallBotRow = {
  id: string;
  meeting_id: string;
  recall_bot_id: string;
  status: string;
  join_at: string | null;
  metadata: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type RecordingRow = {
  id: string;
  meeting_id: string;
  recall_recording_id: string;
  status: string;
  metadata: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type TranscriptRow = {
  id: string;
  meeting_id: string;
  recall_transcript_id: string;
  status: string;
  text: string | null;
  payload: JsonRecord;
  language: string | null;
  created_at: string;
  updated_at: string;
};

export type SpeakerRow = {
  id: string;
  meeting_id: string;
  recall_participant_id: string | null;
  name: string | null;
  email: string | null;
  metadata: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type SpeakerTurnRow = {
  id: string;
  meeting_id: string;
  speaker_id: string | null;
  start_time: number | null;
  end_time: number | null;
  text: string;
  ordinal: number;
  source_payload: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type AnalysisEntityRow = {
  id: string;
  meeting_id: string;
  type: AnalysisEntityType;
  title: string;
  summary: string;
  status: string;
  confidence: number | null;
  payload: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type EvidenceSpanRow = {
  id: string;
  meeting_id: string;
  speaker_turn_id: string | null;
  start_time: number | null;
  end_time: number | null;
  quote: string;
  text_hash: string;
  created_at: string;
  updated_at: string;
};

export type AnalysisEdgeRow = {
  id: string;
  meeting_id: string;
  from_id: string;
  to_id: string;
  type: string;
  confidence: number | null;
  payload: JsonRecord;
  created_at: string;
  updated_at: string;
};

export type JobRow = {
  id: string;
  type: string;
  status: JobStatus;
  payload: JsonRecord;
  attempts: number;
  max_attempts: number;
  run_at: string;
  locked_at: string | null;
  locked_by: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type MeetingDetail = {
  meeting: MeetingRow;
  bot: RecallBotRow | null;
  recording: RecordingRow | null;
  transcript: TranscriptRow | null;
  speakers: SpeakerRow[];
  speakerTurns: SpeakerTurnRow[];
  analysisEntities: AnalysisEntityRow[];
  evidenceSpans: EvidenceSpanRow[];
  analysisEdges: AnalysisEdgeRow[];
};
