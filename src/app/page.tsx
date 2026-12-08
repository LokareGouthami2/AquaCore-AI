import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function RootPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  switch (session.user.role) {
    case "COACH_ADMIN":
      redirect("/dashboard");
    case "PARENT":
      redirect("/portal");
    case "STUDENT":
      redirect("/my");
    default:
      redirect("/login");
  }
}
