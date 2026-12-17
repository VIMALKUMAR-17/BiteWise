import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Field, { PasswordField } from "../components/Field";
import { useAuth } from "../hooks/useAuth";
import { parseApiError } from "../utils/apiErrors";

function validate(f) {
  const e = {};
  if (!f.full_name.trim()) e.full_name = "Enter your full name.";
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.password.length < 8) e.password = "Use at least 8 characters.";
  if (f.confirm_password !== f.password) e.confirm_password = "Passwords do not match.";
  return e;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    setMessage(null);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      await register({ ...form, full_name: form.full_name.trim(), email: form.email.trim() });
      navigate("/onboarding", { replace: true });
    } catch (error) {
      const parsed = parseApiError(error);
      setMessage(parsed.message);
      setErrors(parsed.fields);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Get started</p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-deep">Create your account</h1>
      <p className="mt-2 text-sm text-forest">It takes about a minute. Next you will calibrate your personal goals.</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 grid gap-5">
        <Alert>{message}</Alert>
        <Field label="Full name" autoComplete="name" value={form.full_name} onChange={set("full_name")} error={errors.full_name} />
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint="At least 8 characters. Avoid common passwords and all-number passwords."
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={form.confirm_password}
          onChange={set("confirm_password")}
          error={errors.confirm_password}
        />
        <Button type="submit" loading={busy}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-sm text-forest">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-deep underline underline-offset-2">
          Log in
        </Link>
      </p>
    </>
  );
}
