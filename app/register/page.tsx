import AuthForm from "@/components/AuthForm";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-2 text-center font-display text-3xl">Daftar Akun</h1>
      <p className="mb-8 text-center text-sm text-stone-500">Gratis — bayar hanya saat mengaktifkan undangan.</p>
      <AuthForm mode="register" next={next} />
    </div>
  );
}
