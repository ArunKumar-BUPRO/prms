"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { apiRequest } from "@/lib/api-client";
import type { UserRecord } from "@/types/frontend";
import { InstitutionalSeal } from "@/components/shared/institutional-seal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/";

  const [mode, setMode] = React.useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = React.useState(false);

  async function syncProfile(nameOverride?: string) {
    await apiRequest<UserRecord>("/api/auth/sync", {
      method: "POST",
      body: JSON.stringify(
        nameOverride?.trim() ? { full_name: nameOverride.trim() } : {}
      ),
    });
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setAwaitingConfirmation(false);

    if (!email.trim() || !password) {
      setFormError("Please enter both your institutional email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      await syncProfile();
      toast.success("Signed in successfully.");
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to sign in right now.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setAwaitingConfirmation(false);

    if (!fullName.trim()) {
      setFormError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setFormError("Please enter your institutional email address.");
      return;
    }
    if (password.length < 6) {
      setFormError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (error) {
        setFormError(error.message);
        return;
      }

      if (!data.session) {
        setAwaitingConfirmation(true);
        toast.info(
          "Account created. Please check your email to verify your address before signing in."
        );
        return;
      }

      await syncProfile(fullName.trim());
      toast.success("Account created and profile synced.");
      router.replace("/");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to create account right now.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Institutional Panel */}
      <section className="relative hidden flex-col justify-between bg-[#0F172A] p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div className="flex items-center gap-3.5">
          <InstitutionalSeal className="size-11" variant="light" />
          <div>
            <p className="font-serif text-lg font-semibold tracking-tight text-white">
              PRO Press Release Portal
            </p>
            <p className="text-[11px] font-medium tracking-wider text-amber-200/80 uppercase">
              Public Relations &amp; Media Cell
            </p>
          </div>
        </div>

        <div className="my-12 max-w-md space-y-6">
          <h1 className="font-serif text-3xl leading-[1.2] font-semibold tracking-tight text-white xl:text-4xl">
            Official editorial governance for university communications.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Draft press releases on the official letterhead, route submissions
            through formal review, maintain a complete compliance audit trail,
            and publish print-ready press notes to the institutional archive.
          </p>

          <dl className="grid grid-cols-2 gap-4 border-t border-white/15 pt-6 text-xs">
            <div>
              <dt className="text-slate-400">Reference Format</dt>
              <dd className="mt-1 font-mono font-semibold text-amber-300">
                PRO/2026/001
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Approval Workflow</dt>
              <dd className="mt-1 font-medium text-white">
                Draft · Review · Publish
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="size-4 text-amber-400" />
          <span>Authorized University Staff &amp; Approving Officers Only</span>
        </div>
      </section>

      {/* Right Auth Form Panel */}
      <section className="flex flex-col items-center justify-center bg-[#FAFAFA] px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <InstitutionalSeal className="size-10" />
            <div>
              <p className="font-serif text-lg font-semibold text-[#0F172A]">
                PRO Press Release Portal
              </p>
              <p className="text-xs text-slate-500">
                University Public Relations Office
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_8px_24px_-16px_rgba(15,23,42,0.12)] sm:p-8">
            <div className="mb-6">
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#0F172A]">
                {mode === "signin"
                  ? "Sign in to the portal"
                  : "Create a staff account"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === "signin"
                  ? "Enter your university credentials to access the editorial desk."
                  : "Register with your institutional email to begin."}
              </p>
            </div>

            <Tabs
              value={mode}
              onValueChange={(value) => {
                setMode(value as "signin" | "signup");
                setFormError(null);
                setAwaitingConfirmation(false);
              }}
            >
              <TabsList className="mb-5 grid w-full grid-cols-2 bg-slate-100">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Create Account</TabsTrigger>
              </TabsList>

              {formError ? (
                <div
                  role="alert"
                  className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                >
                  {formError}
                </div>
              ) : null}

              {awaitingConfirmation ? (
                <div className="mb-4 rounded-md border border-amber-200 bg-[#FEF3C7] px-3.5 py-2.5 text-sm text-[#92400E]">
                  Verification link sent to <strong>{email}</strong>. Confirm
                  your email address, then return to the Sign In tab.
                </div>
              ) : null}

              <TabsContent value="signin">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signin-email">Email Address</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        placeholder="pro@university.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-9 bg-white pl-9"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signin-password">Password</Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="signin-password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-9 bg-white pl-9"
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-9 w-full bg-[#0F172A] text-white hover:bg-[#1E293B]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Dr. A. Muthukumar"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-9 bg-white pl-9"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Email Address</Label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="staff@university.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-9 bg-white pl-9"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Password</Label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="signup-password"
                        type="password"
                        autoComplete="new-password"
                        placeholder="Minimum 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-9 bg-white pl-9"
                        required
                        minLength={6}
                      />
                    </div>
                  </div>

                  <p className="rounded-md border border-amber-200 bg-[#FEF3C7]/60 px-3 py-2 text-xs leading-relaxed text-[#92400E]">
                    Note: The very first account created in this portal is
                    automatically assigned the <strong>ADMIN</strong> role.
                    Subsequent accounts default to{" "}
                    <strong>CONTENT_STAFF</strong> until updated by an
                    administrator.
                  </p>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-9 w-full bg-[#0F172A] text-white hover:bg-[#1E293B]"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      "Create Account"
                    )}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA]">
          <Loader2 className="size-5 animate-spin text-slate-400" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
