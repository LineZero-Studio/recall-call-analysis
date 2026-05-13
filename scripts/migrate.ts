import { closeNeo4jDriver, initializeNeo4jConstraints } from "@/lib/storage/neo4j";
import { closePostgresPool, initializePostgres } from "@/lib/storage/postgres";

async function main() {
  await initializePostgres();
  await initializeNeo4jConstraints();
  await closeNeo4jDriver();
  await closePostgresPool();
  console.log("Postgres migrations and Neo4j constraints completed.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
