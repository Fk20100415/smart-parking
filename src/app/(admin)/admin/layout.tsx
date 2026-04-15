import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/map");

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛠️</span>
            <span className="font-semibold">Admin Console</span>
          </div>
          <span className="text-xs text-slate-500">{session.name}</span>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">{children}</div>

      <BottomNav role="ADMIN" />
    </div>
  );
}
