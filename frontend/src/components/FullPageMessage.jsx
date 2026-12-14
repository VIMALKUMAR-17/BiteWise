import { LoaderCircle } from "lucide-react";
import Alert from "./Alert";
import Button from "./Button";

export function FullPageLoader() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
      <LoaderCircle className="h-8 w-8 animate-spin text-deep" aria-hidden="true" />
    </div>
  );
}

export function ConnectionProblem({ message, onRetry }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center gap-4 px-5">
      <h1 className="font-display text-2xl font-bold text-deep">We could not load your account</h1>
      <Alert>{message}</Alert>
      <Button onClick={onRetry} className="justify-self-start">
        Try again
      </Button>
    </main>
  );
}
