import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/map");

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-10 gap-8 bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="w-full max-w-sm text-center space-y-3">
        <div className="text-5xl">🚗</div>
        <h1 className="text-3xl font-bold tracking-tight">Smart Parking</h1>
        <p className="text-slate-600 text-base">
          Reserve a spot at Sangmyung University. 2-hour slots, one active
          reservation at a time — no barriers, no hassle.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-3">
        <Link
          href="/login"
          className="block w-full text-center rounded-xl bg-slate-900 text-white py-3 font-medium active:scale-[0.98] transition"
        >
          Log in
        </Link>
        <Link
          href="/register"
          className="block w-full text-center rounded-xl border border-slate-300 bg-white py-3 font-medium active:scale-[0.98] transition"
        >
          Create an account
        </Link>
      </div>
    </main>
  );
}
