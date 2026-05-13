import neo4j, { type Driver } from "neo4j-driver";
import { getRecallConfig } from "@/lib/recall/config";
import type { MeetingDetail } from "@/lib/storage/types";

let driver: Driver | null = null;

export function getNeo4jDriver(): Driver {
  if (driver) {
    return driver;
  }
  const config = getRecallConfig();
  if (!config.neo4jPassword) {
    throw new Error("Missing NEO4J_PASSWORD.");
  }
  driver = neo4j.driver(
    config.neo4jUri,
    neo4j.auth.basic(config.neo4jUser, config.neo4jPassword),
  );
  return driver;
}

export async function closeNeo4jDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

export async function initializeNeo4jConstraints(): Promise<void> {
  const session = getNeo4jDriver().session();
  try {
    await session.run("CREATE CONSTRAINT meeting_id IF NOT EXISTS FOR (n:Meeting) REQUIRE n.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT entity_id IF NOT EXISTS FOR (n:AnalysisEntity) REQUIRE n.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT evidence_id IF NOT EXISTS FOR (n:Evidence) REQUIRE n.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT turn_id IF NOT EXISTS FOR (n:SpeakerTurn) REQUIRE n.id IS UNIQUE");
    await session.run("CREATE CONSTRAINT speaker_id IF NOT EXISTS FOR (n:Speaker) REQUIRE n.id IS UNIQUE");
  } finally {
    await session.close();
  }
}

function labelForEntity(type: string): string {
  const labels: Record<string, string> = {
    turn_summary: "Summary",
    meeting_summary: "Summary",
    assumption: "Assumption",
    claim: "Claim",
    decision: "Decision",
    task: "Task",
    question: "Question",
    answer: "Answer",
    risk: "Risk",
    artifact: "Artifact",
  };
  return labels[type] ?? "AnalysisEntity";
}

export async function projectMeetingToNeo4j(detail: MeetingDetail): Promise<void> {
  const session = getNeo4jDriver().session();
  try {
    await session.executeWrite(async (tx) => {
      await tx.run(
        `MERGE (m:Meeting {id: $id})
         SET m.title = $title, m.status = $status, m.meeting_url = $meetingUrl`,
        {
          id: detail.meeting.id,
          title: detail.meeting.title,
          status: detail.meeting.status,
          meetingUrl: detail.meeting.meeting_url,
        },
      );

      for (const speaker of detail.speakers) {
        await tx.run(
          `MERGE (s:Speaker {id: $id})
           SET s.name = $name, s.email = $email
           WITH s MATCH (m:Meeting {id: $meetingId}) MERGE (m)-[:HAS_SPEAKER]->(s)`,
          { id: speaker.id, meetingId: detail.meeting.id, name: speaker.name, email: speaker.email },
        );
      }

      for (const turn of detail.speakerTurns) {
        await tx.run(
          `MERGE (t:SpeakerTurn {id: $id})
           SET t.text = $text, t.ordinal = $ordinal, t.start_time = $startTime, t.end_time = $endTime
           WITH t MATCH (m:Meeting {id: $meetingId}) MERGE (m)-[:HAS_TURN]->(t)`,
          {
            id: turn.id,
            meetingId: detail.meeting.id,
            text: turn.text,
            ordinal: turn.ordinal,
            startTime: turn.start_time,
            endTime: turn.end_time,
          },
        );
        if (turn.speaker_id) {
          await tx.run(
            `MATCH (s:Speaker {id: $speakerId}), (t:SpeakerTurn {id: $turnId}) MERGE (s)-[:SPOKE]->(t)`,
            { speakerId: turn.speaker_id, turnId: turn.id },
          );
        }
      }

      for (const evidence of detail.evidenceSpans) {
        await tx.run(
          `MERGE (e:Evidence {id: $id})
           SET e.quote = $quote, e.text_hash = $textHash
           WITH e MATCH (m:Meeting {id: $meetingId}) MERGE (e)-[:MENTIONED_IN]->(m)`,
          {
            id: evidence.id,
            meetingId: detail.meeting.id,
            quote: evidence.quote,
            textHash: evidence.text_hash,
          },
        );
        if (evidence.speaker_turn_id) {
          await tx.run(
            `MATCH (e:Evidence {id: $evidenceId}), (t:SpeakerTurn {id: $turnId}) MERGE (e)-[:SUPPORTED_BY]->(t)`,
            { evidenceId: evidence.id, turnId: evidence.speaker_turn_id },
          );
        }
      }

      for (const entity of detail.analysisEntities) {
        const label = labelForEntity(entity.type);
        await tx.run(
          `MERGE (a:AnalysisEntity:${label} {id: $id})
           SET a.type = $type, a.title = $title, a.summary = $summary, a.status = $status, a.confidence = $confidence
           WITH a MATCH (m:Meeting {id: $meetingId}) MERGE (m)-[:HAS_ANALYSIS]->(a)`,
          {
            id: entity.id,
            meetingId: entity.meeting_id,
            type: entity.type,
            title: entity.title,
            summary: entity.summary,
            status: entity.status,
            confidence: entity.confidence,
          },
        );
      }

      for (const edge of detail.analysisEdges) {
        await tx.run(
          `MATCH (from {id: $fromId}), (to {id: $toId})
           MERGE (from)-[r:RELATED_TO {type: $type, meeting_id: $meetingId}]->(to)
           SET r.confidence = $confidence`,
          {
            fromId: edge.from_id,
            toId: edge.to_id,
            type: edge.type,
            meetingId: edge.meeting_id,
            confidence: edge.confidence,
          },
        );
      }
    });
  } finally {
    await session.close();
  }
}

export async function purgeMeetingFromNeo4j(meetingId: string): Promise<void> {
  const session = getNeo4jDriver().session();
  try {
    await session.run(
      `MATCH (m:Meeting {id: $meetingId})
       OPTIONAL MATCH (m)-[*0..3]-(n)
       DETACH DELETE n`,
      { meetingId },
    );
  } finally {
    await session.close();
  }
}
