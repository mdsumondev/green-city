import { redirect } from "next/navigation";

/**
 * Green City has no landing page and no navigation — the game IS the screen.
 * The root goes straight into /game, which starts instantly as a guest.
 */
export default function Home() {
  redirect("/game");
}
