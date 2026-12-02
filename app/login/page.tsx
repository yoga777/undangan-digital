import AuthForm from "@/components/AuthForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-2 text-center font-display text-3xl">Masuk</h1>
      <p className="mb-8 text-center text-sm text-stone-500">Kelola undangan pernikahan digitalmu.</p>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-center text-sm text-red-700">{error}</p>
      )}
      <AuthForm mode="login" next={next} />
    </div>
  );
}
