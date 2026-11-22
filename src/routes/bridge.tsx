/* eslint-disable prettier/prettier */
import { createFileRoute, redirect } from "@tanstack/react-router";

/**
 * The ITL Bridge AI page is now the home page (/). Old links to /bridge keep working.
 * The ITL AI page lives at /itl-ai.
 */
export const Route = createFileRoute("/bridge")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
