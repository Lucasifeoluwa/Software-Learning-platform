import { AuthForm } from "@/components/learn/auth-form";
import { DocHeader } from "@/components/learn/doc-header";

export default function SignInPage() {
  return (
    <main className="sheet sign-in">
      <DocHeader
        lede={
          <p>
            Everything works without an account; progress saves in this browser. Sign in to keep XP, streaks, review and
            achievements on your account and across devices. Progress you made signed out is added to it.
          </p>
        }
        title="Sign in"
      />
      <AuthForm />
    </main>
  );
}
