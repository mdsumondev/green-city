import Link from "next/link";
import { Sprout, Droplets, Users, Map as MapIcon, Play } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-cream text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-cream">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-xl font-bold text-forest">Green City</span>
          <span className="text-sm text-muted">আমি গাছ</span>
        </div>
        <nav className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/map" className="hidden rounded-full border border-forest/20 px-4 py-2 text-forest-deep sm:inline-block">
            Map
          </Link>
          <Link href="/families" className="hidden rounded-full border border-forest/20 px-4 py-2 text-forest-deep sm:inline-block">
            Families
          </Link>
          <Link href="/leaderboard" className="hidden rounded-full border border-forest/20 px-4 py-2 text-forest-deep sm:inline-block">
            Ranks
          </Link>
          <Link href="/profile" className="hidden rounded-full border border-forest/20 px-4 py-2 text-forest-deep sm:inline-block">
            Profile
          </Link>
          <Link
            href="/game"
            className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-cream hover:bg-forest-deep"
          >
            Play
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-forest-fresh">
          One Seed. One Tree. One Greener Bangladesh.
        </p>
        <h1 className="mt-4 text-4xl font-bold leading-tight text-forest-deep sm:text-6xl">
          Start with a barren plot.
          <br />
          Grow a greener Bangladesh.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
          Plant one seed, water it, protect it, and watch it grow. Connect
          with other players, build a Tree Family, and turn your neighbourhood
          — then your district, then the whole country — green.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/game"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 font-semibold text-cream hover:bg-forest-deep"
          >
            <Play className="h-5 w-5" /> Start playing
          </Link>
          <span className="rounded-full border border-earth/40 px-5 py-3 text-sm text-earth">
            The 3D game world is live — plant, water and grow in your own plot
          </span>
        </div>
        <p className="mt-5 text-sm text-muted">
          Explore:{" "}
          <Link href="/map" className="font-semibold text-forest underline">Bangladesh map</Link>
          {" · "}
          <Link href="/families" className="font-semibold text-forest underline">Tree Families</Link>
          {" · "}
          <Link href="/leaderboard" className="font-semibold text-forest underline">Leaderboard</Link>
          {" · "}
          <Link href="/profile" className="font-semibold text-forest underline">Profile</Link>
        </p>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-6 pb-16 sm:grid-cols-3">
        {[
          {
            icon: Droplets,
            title: "Plant & care",
            text: "Dig, plant, water and protect your trees through every growth stage.",
          },
          {
            icon: Users,
            title: "Tree Family",
            text: "Join friends, share a forest, and grow together.",
          },
          {
            icon: MapIcon,
            title: "Green Bangladesh",
            text: "Your healthy trees turn your region — and the country — greener.",
          },
        ].map(({ icon: Icon, title, text }) => (
          <div
            key={title}
            className="rounded-3xl border border-forest/10 bg-white p-6 text-left shadow-sm"
          >
            <Icon className="h-6 w-6 text-forest-fresh" />
            <h2 className="mt-3 font-semibold text-forest-deep">{title}</h2>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
