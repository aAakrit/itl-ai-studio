/* eslint-disable prettier/prettier */
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, BookOpen, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "@/layouts/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { authService } from "@/services/auth.service";
import { errorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { TermsGateDialog } from "@/features/admin/auth/TermsGateDialog";
import { useIsBridgeProduct } from "@/features/bridge/useBridgeProduct";


export const Route = createFileRoute("/register")({
  component: Register,
  head: () => ({ meta: [{ title: "Create account — ITL AI" }] }),
});

const indianStates = [
  "Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh",
  "Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha",
  "Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal",
  "Delhi","Jammu & Kashmir","Ladakh","Puducherry","Chandigarh","Andaman & Nicobar","Dadra & Nagar Haveli and Daman & Diu","Lakshadweep",
];

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirm: z.string().min(8),
    mobile: z.string().regex(/^[6-9]\d{9}$/, "10-digit Indian mobile"),
    city: z.string().min(2, "Required"),
    state: z.string().min(2, "Required"),
    pincode: z.string().regex(/^\d{6}$/, "6-digit PIN"),
    firm: z.string().max(120).optional().or(z.literal("")),
    address: z.string().max(200).optional().or(z.literal("")),
    telephone: z.string().max(20).optional().or(z.literal("")),
    gstin: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Enter a valid 15-character GSTIN")
      .optional()
      .or(z.literal("")),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

type FormData = z.infer<typeof schema>;

function scorePassword(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}

function Register() {
  const nav = useNavigate();
  const bridge = useIsBridgeProduct();
  const [show, setShow] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormData>({ resolver: zodResolver(schema) });
  const password = form.watch("password") ?? "";
  const strength = useMemo(() => scorePassword(password), [password]);
  const strengthLabel = ["Weak", "Fair", "Good", "Strong", "Excellent"][strength];
  const strengthColor = [
    "bg-destructive",
    "bg-warning",
    "bg-warning",
    "bg-success",
    "bg-success",
  ][strength];

  async function onSubmit(values: FormData) {
    setFormError(null);
    if (!termsAccepted) {
      const msg = "Please read and accept the Terms & Conditions first.";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    try {
      await authService.register({
        name: values.name,
        email: values.email.trim().toLowerCase(),
        password: values.password,
        mobile: values.mobile,
        city: values.city,
        state: values.state,
        pincode: values.pincode,
        firm: values.firm || undefined,
        address: values.address,
        telephone: values.telephone || undefined,
        gstin: values.gstin || undefined,
        product: bridge ? "bridge" : undefined,
      });
    } catch (e) {
      // e.g. "User already exists" — shown on the form AND as a toast, and the page stays put.
      const msg = errorMessage(e, "We couldn't create your account. Please check your details and try again.");
      setFormError(msg);
      toast.error(msg);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    toast.success("Account created. Please sign in once our team has approved it.");
    // Always on to the sign-in page, which tells them what happens next.
    window.location.assign(bridge ? "/login?product=bridge&registered=1" : "/login?registered=1");
  }

  const submitting = form.formState.isSubmitting;
  const err = form.formState.errors;

  return (
    <AuthLayout
      variant={bridge ? "bridge" : "ai"}
      title={bridge ? "Create your ITL account." : "Create your workspace."}
      subtitle={bridge ? "One ITL account for ITL Bridge AI. Connect it to Claude, ChatGPT or Gemini." : "Start free. No credit card required."}
      footer={
        bridge ? (
          <>
            Already have an account?{" "}
            <a href="/login?product=bridge" className="font-semibold text-primary hover:underline">
              Sign in
            </a>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </>
        )
      }
    >
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{formError}</span>
          </div>
        )}
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Account
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="mb-1.5 block text-xs">Full name *</Label>
              <Input placeholder="Your full name" className="h-11" {...form.register("name")} />
              {err.name && <p className="mt-1 text-[11px] text-destructive">{err.name.message}</p>}
            </div>
            <div className="col-span-2">
              <Label className="mb-1.5 block text-xs">Work email *</Label>
              <Input type="email" placeholder="you@firm.in" className="h-11" {...form.register("email")} />
              {err.email && <p className="mt-1 text-[11px] text-destructive">{err.email.message}</p>}
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">Password *</Label>
              <div className="relative">
                <Input
                  type={show ? "text" : "password"}
                  placeholder="At least 8 characters"
                  className="h-11 pr-10"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1.5">
                  <div className="flex gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={cn(
                          "h-1 flex-1 rounded-full transition-colors",
                          i < strength ? strengthColor : "bg-muted",
                        )}
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Strength: {strengthLabel}
                  </p>
                </div>
              )}
              {err.password && <p className="mt-1 text-[11px] text-destructive">{err.password.message}</p>}
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">Confirm password *</Label>
              <Input
                type={show ? "text" : "password"}
                placeholder="Retype password"
                className="h-11"
                {...form.register("confirm")}
              />
              {err.confirm && <p className="mt-1 text-[11px] text-destructive">{err.confirm.message}</p>}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Contact
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-xs">Mobile *</Label>
              <Input placeholder="10-digit mobile" className="h-11" {...form.register("mobile")} />
              {err.mobile && <p className="mt-1 text-[11px] text-destructive">{err.mobile.message}</p>}
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">PIN Code *</Label>
              <Input placeholder="6-digit PIN" className="h-11" {...form.register("pincode")} />
              {err.pincode && <p className="mt-1 text-[11px] text-destructive">{err.pincode.message}</p>}
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">City *</Label>
              <Input placeholder="City" className="h-11" {...form.register("city")} />
              {err.city && <p className="mt-1 text-[11px] text-destructive">{err.city.message}</p>}
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">State *</Label>
              <select
                {...form.register("state")}
                className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select state</option>
                {indianStates.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {err.state && <p className="mt-1 text-[11px] text-destructive">{err.state.message}</p>}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Firm details (optional)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label className="mb-1.5 block text-xs">Company / Firm name</Label>
              <Input placeholder="Firm name" className="h-11" {...form.register("firm")} />
            </div>
            <div className="col-span-2">
              <Label className="mb-1.5 block text-xs">Address *</Label>
              <Input placeholder="Office address" className="h-11" {...form.register("address")} />
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">Telephone</Label>
              <Input placeholder="Office phone" className="h-11" {...form.register("telephone")} />
            </div>
            <div>
              <Label className="mb-1.5 block text-xs">GSTIN</Label>
              <Input
                placeholder="e.g. 22AAAAA0000A1Z5"
                className="h-11 uppercase"
                {...form.register("gstin")}
                onChange={(e) => form.setValue("gstin", e.target.value.toUpperCase())}
              />
              {err.gstin && <p className="mt-1 text-[11px] text-destructive">{err.gstin.message}</p>}
            </div>
          </div>
        </div>

        <div
          className={cn(
            "rounded-lg border p-3.5 transition-colors",
            termsAccepted ? "border-success/40 bg-success/5" : "border-border/60 bg-secondary/20",
          )}
        >
          {termsAccepted ? (
            <div className="flex items-center gap-2.5">
              <Checkbox id="terms-accept" checked disabled className="pointer-events-none" />
              <Label htmlFor="terms-accept" className="text-xs font-medium text-success">
                Terms & Conditions read and accepted.
              </Label>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                1
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium">Before you can create your account</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  Open and read the Terms & Conditions below. Once you scroll to the end, they'll be marked
                  accepted automatically — there's nothing else to click.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTermsOpen(true)}
                  className="mt-2 h-8 gap-1.5 text-xs"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Open Terms & Conditions
                </Button>
              </div>
            </div>
          )}
        </div>

        <Button
          type="submit"
          disabled={submitting || !termsAccepted}
          className="h-11 w-full rounded-xl gradient-primary text-primary-foreground shadow-soft"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating…
            </>
          ) : (
            <>
              <ShieldCheck className="mr-2 h-4 w-4" /> Create account
            </>
          )}
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          By continuing you agree to our{" "}
          <Link to="/terms" className="underline">Terms</Link> and{" "}
          <Link to="/privacy" className="underline">Privacy Policy</Link>.
        </p>
      </form>

      <TermsGateDialog
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onAccept={() => setTermsAccepted(true)}
      />
    </AuthLayout>
  );
}
