"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import type { auth } from "./auth";

/**
 * Browser-side Better Auth client (sign in / sign out / session).
 * The additional-fields plugin types the role/chamber fields on the
 * session user to match the server config.
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
});
