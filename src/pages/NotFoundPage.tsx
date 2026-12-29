import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-6xl font-bold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold">This page went off the menu</h1>
      <p className="mt-2 text-stone-500">The link may be old, or the page has moved.</p>
      <Link to="/" className="btn-primary mt-8">
        Back home
      </Link>
    </div>
  );
}
