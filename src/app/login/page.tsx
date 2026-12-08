import { AquaticBackground } from "@/components/layout/aquatic-background";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <div className="aquatic-login isolate flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <AquaticBackground variant="login" />
      <LoginForm />
      {process.env.PUBLIC_DEMO === "true" && (
        <div className="card-surface mt-4 w-full max-w-sm p-4 text-sm">
          <p className="font-semibold">Public portfolio demo · fictional data only</p>
          <p className="mt-1 text-muted-foreground">Explore the sample academy. Never enter real athlete or personal information. File uploads and account changes are disabled.</p>
          <ul className="mt-3 space-y-1 text-xs">
            <li>Coach: coach@aquacore.ai</li>
            <li>Parent: parent.rahul@aquacore.ai</li>
            <li>Student: student.rahul@aquacore.ai</li>
            <li>Demo password: AquaCore@123</li>
          </ul>
        </div>
      )}
      <p className="mt-7 text-center text-xs text-muted-foreground">Ananta Bodha Labs</p>
    </div>
  );
}
