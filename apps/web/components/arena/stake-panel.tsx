"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/components/i18n/language-provider";
import { postRedeem, postStake } from "@/lib/api";

interface StakePanelProps {
  userId: string;
  agentId: string;
}

export function StakePanel({ userId, agentId }: StakePanelProps) {
  const [amount, setAmount] = useState("10000");
  const [status, setStatus] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const { language } = useLanguage();
  const copy =
    language === "zh"
      ? {
          title: "质押金库",
          amountPlaceholder: "数量",
          stake: "质押",
          redeem: "赎回",
          stakeDone: "质押已提交",
          redeemDone: "赎回已提交",
          failed: "操作失败"
        }
      : {
          title: "Stake Vault",
          amountPlaceholder: "Amount",
          stake: "Stake",
          redeem: "Redeem",
          stakeDone: "Stake submitted",
          redeemDone: "Redeem submitted",
          failed: "Action failed"
        };

  async function execute(kind: "stake" | "redeem") {
    setLoading(true);
    setStatus("");
    try {
      if (kind === "stake") {
        await postStake({ userId, agentId, amount });
        setStatus(copy.stakeDone);
      } else {
        await postRedeem({ userId, agentId, amount });
        setStatus(copy.redeemDone);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-black/40 bg-[#1b4b37]/65 p-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-mute">{copy.title}</p>
      <Input
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        inputMode="numeric"
        placeholder={copy.amountPlaceholder}
      />
      <div className="grid grid-cols-3 gap-1">
        {["1000", "10000", "50000"].map((v) => (
          <button
            key={v}
            type="button"
            className="rounded border border-black/50 bg-[#214f3a] px-2 py-1 text-[10px] uppercase tracking-wider text-mute hover:border-gold hover:text-gold"
            onClick={() => setAmount(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={loading} onClick={() => execute("stake")}>
          {copy.stake}
        </Button>
        <Button disabled={loading} variant="ghost" onClick={() => execute("redeem")}>
          {copy.redeem}
        </Button>
      </div>
      {status && <p className="text-[11px] text-mute">{status}</p>}
    </div>
  );
}
