import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-2 text-center font-display text-3xl">Masuk</h1>
      <p className="mb-8 text-center text-sm text-stone-500">Kelola undangan pernikahan digitalmu.</p>
      <AuthForm mode="login" />
    </div>
  );
}
