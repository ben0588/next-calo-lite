import type { Metadata } from "next";
import { createAlternates } from "@/lib/alternatesMetadata";

export const metadata: Metadata = {
  title: "7 日熱量趨勢",
  description: "回顧過去一週飲食熱量累積、日均攝取與達標表現。",
  alternates: createAlternates("/trend"),
};

export default function TrendLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
