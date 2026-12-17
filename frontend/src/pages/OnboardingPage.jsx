import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Field from "../components/Field";
import { Logo } from "../components/Logo";
import OptionGroup from "../components/OptionGroup";
import { useAuth } from "../hooks/useAuth";
import { parseApiError } from "../utils/apiErrors";
import { ACTIVITY_LEVELS, GENDERS, GOALS } from "../utils/profileOptions";
import { emptyProfileValues, payloadFromValues, validateProfile } from "../utils/profileValidation";

const STEPS = [
  {
    title: "About you",
    intro: "We use these details to estimate your resting daily energy needs.",
    why: "Age, gender, and height power the Mifflin-St Jeor formula so your starting calorie estimate fits your body.",
    fields: ["age", "gender", "height_cm"],
  },
  {
    title: "Your weight",
    intro: "Where you are now, and where you would like to be.",
    why: "Current weight sets your daily hydration baseline, and target weight helps check that your goal direction makes sense.",
    fields: ["current_weight_kg", "target_weight_kg"],
  },
  {
    title: "Your plan",
    intro: "How active you are and what you want to achieve.",
    why: "Activity level scales your daily energy burn, and your main goal sets a gentle calorie target. Next, you'll see your personalized daily targets on your Dashboard.",
    fields: ["activity_level", "fitness_goal"],
  },
];

function storageKeyFor(profile) {
  return `bitewise_onboarding_${profile?.email || "draft"}`;
}

function readDraft(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const step = Number.isInteger(parsed?.step)
      ? Math.max(0, Math.min(STEPS.length - 1, parsed.step))
      : 0;
    return {
      step,
      values: { ...emptyProfileValues(), ...(parsed?.values || {}) },
    };
  } catch {
    return null;
  }
}

export default function OnboardingPage() {
  const { profile, saveProfile, logout } = useAuth();
  const navigate = useNavigate();
  const storageKey = storageKeyFor(profile);
  const initialDraft = readDraft(storageKey);

  const [step, setStep] = useState(() => initialDraft?.step ?? 0);
  const [values, setValues] = useState(() => initialDraft?.values ?? emptyProfileValues());
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [crossStepTarget, setCrossStepTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const logoutTriggerRef = useRef(null);
  const logoutCancelRef = useRef(null);
  const logoutDialogRef = useRef(null);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const pick = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ step, values }));
    } catch {
      /* ignore storage quota or private-mode restrictions */
    }
  }, [storageKey, step, values]);

  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    logoutCancelRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setLogoutConfirmOpen(false);
        logoutTriggerRef.current?.focus();
        return;
      }
      if (event.key === "Tab" && logoutDialogRef.current) {
        const buttons = [...logoutDialogRef.current.querySelectorAll("button:not([disabled])")];
        if (!buttons.length) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [logoutConfirmOpen]);

  function clearDraft() {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  }

  function next() {
    const found = validateProfile(values, current.fields);
    setErrors(found);
    setCrossStepTarget(null);
    if (Object.keys(found).length > 0) {
      setMessage("Please fix the highlighted fields before continuing.");
      return;
    }
    setMessage(null);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  function handleValidationFailure(found, fallbackMessage) {
    setErrors(found);
    const badStep = STEPS.findIndex((s) => s.fields.some((f) => found[f]));
    if (badStep !== -1 && badStep !== step) {
      const firstBadField = STEPS[badStep].fields.find((f) => found[f]);
      setCrossStepTarget({ stepIndex: badStep, title: STEPS[badStep].title });
      setMessage(
        `${found[firstBadField]} Review Step ${badStep + 1} (${STEPS[badStep].title}) or adjust your selection here.`
      );
      return;
    }
    setCrossStepTarget(null);
    setMessage(fallbackMessage || "Please fix the highlighted fields before finishing.");
  }

  async function finish() {
    const found = validateProfile(values);
    if (Object.keys(found).length > 0) {
      handleValidationFailure(found);
      return;
    }

    setErrors({});
    setMessage(null);
    setCrossStepTarget(null);
    setBusy(true);
    try {
      await saveProfile(payloadFromValues(values));
      clearDraft();
      navigate("/dashboard", { replace: true, state: { justOnboarded: true } });
    } catch (error) {
      const parsed = parseApiError(error);
      handleValidationFailure(parsed.fields, parsed.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      clearDraft();
      await logout();
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-deep focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 py-5">
        <Link to="/onboarding" aria-label="BiteWise setup" className="inline-flex rounded-xl">
          <Logo size={36} />
        </Link>
        <button
          ref={logoutTriggerRef}
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-3 text-sm font-semibold text-deep underline underline-offset-4 hover:bg-sage/45"
        >
          Log out
        </button>
      </header>

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-2xl px-5 pb-16 pt-2 outline-none">
        <div className="rounded-3xl border border-sage bg-white p-6 shadow-xs sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
            Step {step + 1} of {STEPS.length}
          </p>
          <div className="mt-2.5 flex gap-2" aria-hidden="true">
            {STEPS.map((s, i) => (
              <span key={s.title} className={`h-2 flex-1 rounded-full transition ${i <= step ? "bg-brand" : "bg-sage/75"}`} />
            ))}
          </div>

          <h1 className="mt-7 font-display text-3xl font-extrabold tracking-tight text-deep">
            {step === 0 && firstName ? `Welcome, ${firstName}. ` : ""}
            {current.title}
          </h1>
          <p className="mt-2 text-forest">{current.intro}</p>
          <p className="mt-3 rounded-2xl border border-sage/80 bg-ivory/80 px-4 py-3 text-sm text-forest">
            <strong className="text-deep">Why we ask: </strong>
            {current.why}
          </p>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            isLast ? finish() : next();
          }}
          className="mt-8 grid gap-6"
        >
          {message && (
            <div className="grid gap-2">
              <Alert>{message}</Alert>
              {crossStepTarget && (
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMessage(null);
                      setCrossStepTarget(null);
                      setStep(crossStepTarget.stepIndex);
                    }}
                    className="min-h-[44px]"
                  >
                    Go to Step {crossStepTarget.stepIndex + 1}: {crossStepTarget.title}
                  </Button>
                </div>
              )}
            </div>
          )}

          {step === 0 && (
            <>
              <Field label="Age" inputMode="numeric" value={values.age} onChange={set("age")} error={errors.age} adornment="years" />
              <OptionGroup legend="Gender" name="gender" options={GENDERS} value={values.gender} onChange={pick("gender")} error={errors.gender} columns={3} />
              <Field label="Height" inputMode="decimal" value={values.height_cm} onChange={set("height_cm")} error={errors.height_cm} adornment="cm" />
            </>
          )}

          {step === 1 && (
            <>
              <Field label="Current weight" inputMode="decimal" value={values.current_weight_kg} onChange={set("current_weight_kg")} error={errors.current_weight_kg} adornment="kg" />
              <Field
                label="Target weight"
                inputMode="decimal"
                value={values.target_weight_kg}
                onChange={set("target_weight_kg")}
                error={errors.target_weight_kg}
                adornment="kg"
                hint="Already at your goal weight? Enter the same number as above."
              />
            </>
          )}

          {step === 2 && (
            <>
              <OptionGroup legend="Activity level" name="activity_level" options={ACTIVITY_LEVELS} value={values.activity_level} onChange={pick("activity_level")} error={errors.activity_level} />
              <OptionGroup legend="Main goal" name="fitness_goal" options={GOALS} value={values.fitness_goal} onChange={pick("fitness_goal")} error={errors.fitness_goal} />
            </>
          )}

          <p className="text-xs leading-5 text-muted">
            Daily targets are general wellness estimates, not medical advice.
          </p>

          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setErrors({});
                  setMessage(null);
                  setCrossStepTarget(null);
                  setStep(step - 1);
                }}
                className="min-h-[44px]"
              >
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={busy} className="min-h-[44px]">
              {isLast ? "Finish setup" : "Continue"}
            </Button>
          </div>
        </form>
        </div>
      </main>

      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep/30 p-4 backdrop-blur-xs">
          <div
            ref={logoutDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="onboarding-logout-title"
            aria-describedby="onboarding-logout-desc"
            className="w-full max-w-sm rounded-3xl border border-sage bg-white p-6 shadow-xl"
          >
            <h2 id="onboarding-logout-title" className="font-display text-xl font-bold text-deep">
              Log out of BiteWise?
            </h2>
            <p id="onboarding-logout-desc" className="mt-2 text-sm text-muted">
              Your setup is not saved to your profile yet. You can finish setup anytime when you sign back in.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                ref={logoutCancelRef}
                variant="secondary"
                onClick={() => {
                  setLogoutConfirmOpen(false);
                  logoutTriggerRef.current?.focus();
                }}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={loggingOut}
                onClick={confirmLogout}
                className="min-h-[44px]"
              >
                Confirm log out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
