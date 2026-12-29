import { ButtonLink } from '../components/ui';

export default function NotFound() {
  return (
    <div className="max-w-lg">
      <h1 className="font-display text-4xl font-bold tracking-tight">Picture abhi baaki hai…</h1>
      <p className="mt-3 text-muted">…but this page doesn't exist. Check the address, or head back home.</p>
      <ButtonLink to="/" variant="primary" className="mt-6">Back to home</ButtonLink>
    </div>
  );
}
