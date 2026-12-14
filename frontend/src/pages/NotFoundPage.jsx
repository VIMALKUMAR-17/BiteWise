import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-deep">Page not found</h1>
      <p className="mt-3 text-forest">That address does not exist in BiteWise.</p>
      <Link to="/" className="mt-6 inline-block rounded-full bg-deep px-5 py-2 text-sm font-semibold text-white hover:bg-forest">
        Back to the start
      </Link>
    </main>
  );
}
