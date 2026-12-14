import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
  { title: "About you", intro: "We use these details to estimate your daily calorie needs.", fields: ["age", "gender", "height_cm"] },
  { title: "Your weight", intro: "Where you are now, and where you would like to be.", fields: ["current_weight_kg", "target_weight_kg"] },
  { title: "Your plan", intro: "How active you are and what you want to achieve.", fields: ["activity_level", "fitness_goal"] },
];

export default function OnboardingPage() {
  const { profile, saveProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState(emptyProfileValues());
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const pick = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));
  const firstName = profile?.full_name?.split(" ")[0];

  function next() {
    const found = validateProfile(values, current.fields);
    setErrors(found);
    if (Object.keys(found).length === 0) setStep(step + 1);
  }

  async function finish() {
    const found = validateProfile(values);
    setErrors(found);
    setMessage(null);
    const badStep = STEPS.findIndex((s) => s.fields.some((f) => found[f]));
    if (badStep !== -1) return setStep(badStep);

    setBusy(true);
    try {
      await saveProfile(payloadFromValues(values));
      navigate("/dashboard", { replace: true });
    } catch (error) {
      const parsed = parseApiError(error);
      setErrors(parsed.fields);
      setMessage(parsed.message);
      const serverBadStep = STEPS.findIndex((s) => s.fields.some((f) => parsed.fields[f]));
      if (serverBadStep !== -1) setStep(serverBadStep);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 py-5">
        <Logo size={34} />
        <button type="button" onClick={logout} className="text-sm font-semibold text-deep underline underline-offset-2">
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-xl px-5 pb-16 pt-4">
        <p className="text-sm font-semibold text-forest">
          Step {step + 1} of {STEPS.length}
        </p>
        <div className="mt-2 flex gap-2" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.title} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-forest/15"}`} />
          ))}
        </div>

        <h1 className="mt-8 font-display text-3xl font-bold tracking-tight text-deep">
          {step === 0 && firstName ? `Welcome, ${firstName}. ` : ""}
          {current.title}
        </h1>
        <p className="mt-2 text-forest">{current.intro}</p>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            isLast ? finish() : next();
          }}
          className="mt-8 grid gap-6"
        >
          <Alert>{message}</Alert>

          {step === 0 && (
            <>
              <Field label="Age" inputMode="numeric" value={values.age} onChange={set("age")} error={errors.age} adornment="years" />
              <OptionGroup legend="Gender" name="gender" options={GENDERS} value={values.gender} onChange={pick("gender")} error={errors.gender} columns={3} />
              <Field label="Height" inputMode="decimal" value={values.height_cm} onChange={set("height_cm")} error={errors.height_cm} adornment="cm" />
              <p className="text-sm text-forest/80">Daily targets are general estimates, not medical advice.</p>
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

          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 0 ? (
              <Button variant="secondary" onClick={() => { setErrors({}); setStep(step - 1); }}>
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={busy}>
              {isLast ? "Finish setup" : "Continue"}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
