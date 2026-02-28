import { StakeEventType, prisma } from "@ponymarket/db";

function initializeShareSupply(bankroll: bigint, shareSupply: bigint): bigint {
  if (shareSupply > 0n) {
    return shareSupply;
  }
  return bankroll > 0n ? bankroll : 1n;
}

function mintShares(amount: bigint, bankroll: bigint, shareSupply: bigint): bigint {
  if (bankroll <= 0n || shareSupply <= 0n) {
    return amount;
  }
  return (amount * shareSupply) / bankroll;
}

function burnShares(amount: bigint, bankroll: bigint, shareSupply: bigint): bigint {
  if (bankroll <= 0n || shareSupply <= 0n) {
    return amount;
  }
  return (amount * shareSupply) / bankroll;
}

export async function stakeToAgent(input: {
  userId: string;
  agentId: string;
  amount: bigint;
}) {
  return prisma.$transaction(
    async (tx) => {
      const [user, agent] = await Promise.all([
        tx.user.findUnique({ where: { id: input.userId } }),
        tx.agent.findUnique({ where: { id: input.agentId } })
      ]);
      if (!user) {
        throw new Error("User not found");
      }
      if (!agent) {
        throw new Error("Agent not found");
      }
      if (user.balance < input.amount) {
        throw new Error("Insufficient user balance");
      }
      if (input.amount <= 0n) {
        throw new Error("Stake amount must be positive");
      }

      const activeShareSupply = initializeShareSupply(agent.bankroll, agent.shareSupply);
      const shares = mintShares(input.amount, agent.bankroll, activeShareSupply);
      if (shares <= 0n) {
        throw new Error("Stake amount too small for current NAV");
      }

      await tx.user.update({
        where: { id: user.id },
        data: {
          balance: { decrement: input.amount }
        }
      });

      await tx.agent.update({
        where: { id: agent.id },
        data: {
          bankroll: { increment: input.amount },
          shareSupply: { set: activeShareSupply + shares }
        }
      });

      await tx.stake.upsert({
        where: {
          userId_agentId: {
            userId: user.id,
            agentId: agent.id
          }
        },
        update: {
          principal: { increment: input.amount },
          shares: { increment: shares }
        },
        create: {
          userId: user.id,
          agentId: agent.id,
          principal: input.amount,
          shares
        }
      });

      await tx.stakeEvent.create({
        data: {
          userId: user.id,
          agentId: agent.id,
          type: StakeEventType.STAKE,
          amount: input.amount,
          sharesDelta: shares,
          snapshotNav: agent.bankroll
        }
      });

      return { sharesMinted: shares.toString() };
    },
    { isolationLevel: "Serializable" }
  );
}

export async function redeemFromAgent(input: {
  userId: string;
  agentId: string;
  amount: bigint;
}) {
  return prisma.$transaction(
    async (tx) => {
      const [stake, agent] = await Promise.all([
        tx.stake.findUnique({
          where: {
            userId_agentId: {
              userId: input.userId,
              agentId: input.agentId
            }
          }
        }),
        tx.agent.findUnique({ where: { id: input.agentId } })
      ]);

      if (!stake || !agent) {
        throw new Error("Stake position not found");
      }
      if (input.amount <= 0n) {
        throw new Error("Redeem amount must be positive");
      }
      if (agent.bankroll < input.amount) {
        throw new Error("Agent bankroll too low for redeem");
      }

      const activeShareSupply = initializeShareSupply(agent.bankroll, agent.shareSupply);
      const sharesToBurn = burnShares(input.amount, agent.bankroll, activeShareSupply);

      if (sharesToBurn <= 0n || stake.shares < sharesToBurn) {
        throw new Error("Insufficient staked shares");
      }

      await tx.user.update({
        where: { id: input.userId },
        data: {
          balance: { increment: input.amount }
        }
      });

      await tx.agent.update({
        where: { id: input.agentId },
        data: {
          bankroll: { decrement: input.amount },
          shareSupply: { set: activeShareSupply - sharesToBurn }
        }
      });

      const remainingShares = stake.shares - sharesToBurn;
      const remainingPrincipal =
        input.amount >= stake.principal ? 0n : stake.principal - input.amount;

      if (remainingShares === 0n) {
        await tx.stake.delete({ where: { id: stake.id } });
      } else {
        await tx.stake.update({
          where: { id: stake.id },
          data: {
            shares: remainingShares,
            principal: remainingPrincipal
          }
        });
      }

      await tx.stakeEvent.create({
        data: {
          userId: input.userId,
          agentId: input.agentId,
          type: StakeEventType.UNSTAKE,
          amount: input.amount,
          sharesDelta: -sharesToBurn,
          snapshotNav: agent.bankroll
        }
      });

      return {
        sharesBurned: sharesToBurn.toString()
      };
    },
    { isolationLevel: "Serializable" }
  );
}

