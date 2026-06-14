import React from "react";

import { NewDeckFlow } from "@/components/decks/NewDeckFlow";
import { ProtectedAppShell } from "@/components/layout/ProtectedAppShell";
import { requireCurrentUserForPage } from "@/lib/auth/page";

export default async function NewDeckPage() {
  const user = await requireCurrentUserForPage("/decks/new");

  return (
    <ProtectedAppShell active="create" userEmail={user.email}>
      <NewDeckFlow />
    </ProtectedAppShell>
  );
}
