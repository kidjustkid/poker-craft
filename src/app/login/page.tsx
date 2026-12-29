import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const messages = new Map([
  ["state", "Вход отменён или время ожидания истекло. Попробуйте ещё раз."],
  ["github", "GitHub не ответил. Попробуйте ещё раз."],
  ["forbidden", "У этого аккаунта нет доступа к Poker Craft."],
  ["config", "Вход ещё не настроен. Проверьте настройки GitHub OAuth на сервере."],
]);

export default async function Login({ searchParams }: {
  searchParams: Promise<{error?: string}>;
}) {
  if (await getSession()) redirect("/");
  const message = messages.get((await searchParams).error ?? "");
  return <>
    <div className="cards" aria-hidden="true">
      <i>A<span>♠</span></i><i>A<span>♥</span></i>
    </div>
    <h1>Poker Craft</h1>
    <p>Разбирайте раздачи и следите<br/>за своим прогрессом.</p>
    <a href="/auth/github">Войти через GitHub</a>
    {message && <aside role="alert">{message}</aside>}
  </>;
}
