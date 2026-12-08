import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { useEffect, useState } from "react";
import { db } from "@/lib/local-db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type { CefrLevel } from "@/components/cefr-progress";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — CLOE Prep" }] }),
  component: ProfilePage,
});

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

function ProfilePage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [target, setTarget] = useState<CefrLevel | "">("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await db.auth.getUser();
      if (!u.user) return;
      const { data } = await db
        .from("profiles")
        .select("full_name, target_cefr_level")
        .eq("id", u.user.id)
        .maybeSingle();
      setFullName(data?.full_name ?? "");
      setTarget((data?.target_cefr_level as CefrLevel) ?? "");
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    const { data: u } = await db.auth.getUser();
    if (!u.user) return;
    const { error } = await db
      .from("profiles")
      .update({
        full_name: fullName,
        target_cefr_level: target || null,
      })
      .eq("id", u.user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated.");
  };

  // Progress lives in this browser only, so "signing out" means starting over.
  const resetProgress = async () => {
    if (!window.confirm("Delete all your progress on this device and start again?")) return;
    await db.auth.signOut();
    navigate({ to: "/" });
  };

  return (
    <AppShell>
      <div className="p-5 md:p-10 max-w-2xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold text-primary">Profile</h1>
        <div className="mt-6 rounded-3xl bg-card border border-border p-6 md:p-8 shadow-card space-y-4">
          <p className="text-sm text-muted-foreground">
            Your progress is saved in this browser, on this device. There's no account to sign in
            to.
          </p>
          <div>
            <Label htmlFor="fn">Full name</Label>
            <Input id="fn" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label>Target CEFR level</Label>
            <Select value={target || undefined} onValueChange={(v) => setTarget(v as CefrLevel)}>
              <SelectTrigger>
                <SelectValue placeholder="Pick a level" />
              </SelectTrigger>
              <SelectContent>
                {LEVELS.map((l) => (
                  <SelectItem key={l} value={l}>
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              onClick={save}
              disabled={saving}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              Save changes
            </Button>
            <Button variant="outline" onClick={resetProgress}>
              Reset my progress
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
