import Link from "next/link";
import { Sprout } from "lucide-react";

export default function GamePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-forest-deep px-6 text-center text-cream">
      <Sprout className="h-12 w-12 text-forest-fresh" />
      <h1 className="mt-4 text-3xl font-bold">Green City — আমি গাছ</h1>
      <p className="mt-3 max-w-md text-cream/80">
        The 3D game world is being built. In the next phase this page becomes
        your barren plot, your first seed, and your first tree.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-cream px-5 py-2 text-sm font-semibold text-forest-deep"
      >
        Back to home
      </Link>
    </main>
  );
}
