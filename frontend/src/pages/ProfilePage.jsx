import { useRef, useState } from "react";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Field from "../components/Field";
import OptionGroup from "../components/OptionGroup";
import PageHeader from "../components/PageHeader";
import { SurfaceCard } from "../components/SurfaceCard";
import TargetsPanel from "../components/TargetsPanel";
import { useAuth } from "../hooks/useAuth";
import { useGoals } from "../hooks/useGoals";
import { parseApiError } from "../utils/apiErrors";
import { ACTIVITY_LEVELS, GENDERS, GOALS } from "../utils/profileOptions";
import { payloadFromValues, validateProfile, valuesFromProfile } from "../utils/profileValidation";

export default function ProfilePage() {
  const { profile, saveProfile } = useAuth();
  const targets = useGoals();
  const [name, setName] = useState(profile.full_name);
  const [values, setValues] = useState(valuesFromProfile(profile));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const statusRef = useRef(null);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const pick = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));

  async function onSubmit(e) {
    e.preventDefault();
    setSaved(false);
    setMessage(null);
    const found = validateProfile(values);
    if (!name.trim()) found.full_name = "Enter your full name.";
    setErrors(found);
    if (Object.keys(found).length) {
      setMessage("Please fix the highlighted fields.");
      statusRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await saveProfile({ ...payloadFromValues(values), full_name: name.trim() });
      setSaved(true);
      targets.reload(); // targets are recalculated on the server whenever the profile is saved
    } catch (error) {
      const parsed = parseApiError(error);
      setMessage(parsed.message);
      setErrors(parsed.fields);
      statusRef.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Profile & Targets"
        title="Your profile"
        subtitle="Changes here update your daily calorie, macro, and hydration targets."
      />

      <div className="mt-8 grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
      <form onSubmit={onSubmit} noValidate className="grid min-w-0 gap-6">
        <div ref={statusRef} tabIndex={-1} className="outline-none">
          {message && <Alert>{message}</Alert>}
          {saved && <Alert kind="success">Profile saved.</Alert>}
        </div>

        <SurfaceCard className="grid gap-5">
          <h2 className="font-display text-lg font-bold text-deep">Account & metrics</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.full_name} />
            <Field label="Email" value={profile.email} readOnly hint="Your email is your login and cannot be changed here." />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Age" inputMode="numeric" value={values.age} onChange={set("age")} error={errors.age} adornment="years" />
            <Field label="Height" inputMode="decimal" value={values.height_cm} onChange={set("height_cm")} error={errors.height_cm} adornment="cm" />
            <Field label="Current weight" inputMode="decimal" value={values.current_weight_kg} onChange={set("current_weight_kg")} error={errors.current_weight_kg} adornment="kg" />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Target weight" inputMode="decimal" value={values.target_weight_kg} onChange={set("target_weight_kg")} error={errors.target_weight_kg} adornment="kg" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="grid gap-6">
          <OptionGroup legend="Gender" name="gender" options={GENDERS} value={values.gender} onChange={pick("gender")} error={errors.gender} columns={3} />
          <OptionGroup legend="Activity level" name="activity_level" options={ACTIVITY_LEVELS} value={values.activity_level} onChange={pick("activity_level")} error={errors.activity_level} />
          <OptionGroup legend="Main goal" name="fitness_goal" options={GOALS} value={values.fitness_goal} onChange={pick("fitness_goal")} error={errors.fitness_goal} />
        </SurfaceCard>

        <div>
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
      <TargetsPanel status={targets.status} goals={targets.goals} error={targets.error} />
      </div>
    </div>
  );
}
