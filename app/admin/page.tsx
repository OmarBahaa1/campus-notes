import type { Metadata } from "next";
import { Suspense } from "react";
import Dashboard from "@/components/admin/Dashboard";
import LoginForm from "@/components/admin/LoginForm";
import { isAdmin } from "@/lib/admin/session";

export const metadata: Metadata = {
  title: "لوحة المتابعة | Campus Notes",
  description: null,
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    // Plain paper: the notebook rules behind the public form would cut through the charts.
    <main className="min-h-dvh bg-paper">
      <Suspense>
        <Gate />
      </Suspense>
    </main>
  );
}

async function Gate() {
  return (await isAdmin()) ? <Dashboard /> : <LoginForm />;
}
