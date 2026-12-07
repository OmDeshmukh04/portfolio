import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { CompetitiveProfiles } from "@/components/competitive-profiles";

export const metadata: Metadata = {
  title: "Competitive Programming | Om Deshmukh",
};

export default function CompetitiveProgramming() {
  return (
    <main className="page competitive-page">
      <PageHeading
        eyebrow="LeetCode · Codeforces"
        title="Competitive Programming"
      />
      <div className="coding-career-link">
        <Link className="button-link secondary" href="/career-dashboard">
          Career dashboard
        </Link>
      </div>
      <CompetitiveProfiles />
    </main>
  );
}
