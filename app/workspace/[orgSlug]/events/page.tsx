import { redirect } from "next/navigation";

export default async function WorkspaceEventsRedirect({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;
  redirect(`/events/manage?org=${encodeURIComponent(orgSlug)}`);
}
