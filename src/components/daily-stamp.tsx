"use client";

import { useEffect, useState } from "react";
import { dailyIndex } from "@/lib/daily";

export function DailyStamp({ className = "" }: { className?: string }) {
  const [label, setLabel] = useState("DAILY #—");
  useEffect(() => {
    setLabel(`DAILY #${dailyIndex()}`);
  }, []);
  return <p className={`font-mono text-xs font-bold tracking-wide ${className}`}>{label}</p>;
}
