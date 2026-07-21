import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getAdminPageAccess } from "@/lib/admin/admin-page-auth";

export async function requireAdminPage() {
  const headerStore = await headers();
  const access = await getAdminPageAccess(
    headerStore.get("cookie"),
    process.env.CAREERDECK_SESSION_SECRET ?? "",
    new Date(),
    new Headers({ "user-agent": headerStore.get("user-agent") ?? "", "accept-language": headerStore.get("accept-language") ?? "" }),
  );

  if (!access.authorized) {
    redirect(access.redirectTo);
  }

  return access.admin;
}
