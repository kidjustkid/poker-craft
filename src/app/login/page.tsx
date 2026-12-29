import { Header } from "../header";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const messages = new Map([
  ["state", "Sign-in was canceled or timed out. Please try again."],
  ["github", "Couldn’t sign in with GitHub. Please try again."],
  ["forbidden", "This GitHub account doesn’t have access to Poker Craft."],
  ["config", "GitHub sign-in hasn’t been configured yet."],
]);

export default async function Login({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await getSession()) redirect("/");
  const message = messages.get((await searchParams).error ?? "");
  return (
    <>
      <Header />
      <main>
        <section>
          <div className="cards" aria-hidden="true">
            <i>A<span>♠</span></i><i>A<span>♥</span></i>
          </div>
          <h1>Sign in to Poker Craft</h1>
          <p>Review your hands and track your progress.</p>
          <a href="/auth/github">
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.49-2.7-.94-2.7-.94-.36-.93-.89-1.17-.89-1.17-.73-.5.05-.49.05-.49.81.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.88.31-1.6.83-2.16-.08-.2-.36-1.02.08-2.13 0 0 .68-.22 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.11.16 1.93.08 2.13.52.56.83 1.28.83 2.16 0 3.08-1.88 3.75-3.66 3.95.29.25.54.74.54 1.5v2.18c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/>
            </svg>
            Continue with GitHub
          </a>
          {message && <aside role="alert">{message}</aside>}
        </section>
      </main>
    </>
  );
}
