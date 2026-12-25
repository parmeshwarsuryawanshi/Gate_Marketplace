import { redirect } from "next/navigation";

export default function AdminMeteringRedirectPage() {
  redirect("/admin?tab=metering");
}
