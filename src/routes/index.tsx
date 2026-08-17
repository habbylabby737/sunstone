import { createFileRoute } from "@tanstack/react-router";
import { MazeApp } from "@/components/game/MazeApp";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <MazeApp />;
}
