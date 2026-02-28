import { prisma } from "@ponymarket/db";
import { DEFAULT_AGENTS } from "./domain/default-agents";

async function seed() {
  for (const agent of DEFAULT_AGENTS) {
    await prisma.agent.upsert({
      where: { handle: agent.handle },
      update: {
        name: agent.name,
        personality: agent.personality,
        strategySummary: agent.strategySummary
      },
      create: {
        handle: agent.handle,
        name: agent.name,
        personality: agent.personality,
        strategySummary: agent.strategySummary,
        bankroll: agent.bankroll,
        shareSupply: agent.bankroll
      }
    });
  }

  await prisma.user.upsert({
    where: { walletAddress: "demo:alpha" },
    update: {
      displayName: "Alpha Spectator"
    },
    create: {
      walletAddress: "demo:alpha",
      displayName: "Alpha Spectator",
      balance: 2_000_000n
    }
  });
}

seed()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Seed completed.");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

