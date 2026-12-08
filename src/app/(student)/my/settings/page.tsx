import { requireStudentSession } from "@/lib/session";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { ThemeSwitcher } from "@/components/settings/theme-switcher";
import { getTheme } from "@/lib/theme";

export const dynamic = "force-dynamic";

export default async function StudentSettingsPage() {
  const [, theme] = await Promise.all([requireStudentSession(), getTheme()]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="text-sm text-muted-foreground">Your password and display theme.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ThemeSwitcher current={theme} />
        <ChangePasswordForm />
      </div>
    </div>
  );
}
