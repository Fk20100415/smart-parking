import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { prisma } from "@/lib/prisma";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: Number(session.sub) },
    select: {
      id: true,
      universityId: true,
      name: true,
      role: true,
      vehicleNumber: true,
      paymentStatus: true,
      isBlocked: true,
    },
  });

  if (!user) redirect("/login");

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">🚗</span>
            <span className="font-semibold">Smart Parking</span>
          </div>
          <span className="text-xs text-slate-500">
            {user.name} · {user.role.toLowerCase()}
          </span>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4">{children}</div>

      <BottomNav role={user.role} />
    </div>
  );
}
