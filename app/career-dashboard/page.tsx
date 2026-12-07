import type { Metadata } from "next";
import Dashboard from "@/components/career/career-dashboard";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "Career Dashboard | Om Deshmukh",
  description:
    "Weekly milestones, Codeforces rating history and Monday reviews.",
  robots: { index: false, follow: false },
};

export default function CareerDashboardPage() {
  return (
    <div className="career-workspace">
      <Dashboard />
    </div>
  );
}
