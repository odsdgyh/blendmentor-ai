import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser().catch(() => null);
  if (user) {
    redirect(user.role === "admin" ? "/admin" : "/app");
  }
  return <AuthForm mode="login" />;
}
