import { ensureRunsSeeded, seedGuestWorkspace } from "../src/server/auth";

async function main() {
  const runsCount = await ensureRunsSeeded();
  const itemsCount = await seedGuestWorkspace("cli-seed");
  console.log(`Seeded ${runsCount} runs and ${itemsCount} guest library items.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
