import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import Button from "../components/Button";
import Field, { PasswordField } from "../components/Field";
import { useAuth } from "../hooks/useAuth";
import { parseApiError } from "../utils/apiErrors";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const clientErrors = {};
    if (!form.email.trim()) clientErrors.email = "Enter your email.";
    if (!form.password) clientErrors.password = "Enter your password.";
    setErrors(clientErrors);
    setMessage(null);
    if (Object.keys(clientErrors).length) return;

    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from?.pathname ?? "/dashboard", { replace: true });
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
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Welcome back</p>
      <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-deep">Log in</h1>
      <p className="mt-2 text-sm text-forest">Pick up where you left off in your daily nutrition workspace.</p>
      <form onSubmit={onSubmit} noValidate className="mt-7 grid gap-5">
        <Alert>{message}</Alert>
        <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} />
        <PasswordField label="Password" autoComplete="current-password" value={form.password} onChange={set("password")} error={errors.password} />
        <Button type="submit" loading={busy}>
          Log in
        </Button>
      </form>
      <p className="mt-6 text-sm text-forest">
        New to BiteWise?{" "}
        <Link to="/register" className="font-semibold text-deep underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </>
  );
}
