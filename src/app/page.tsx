import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export default async function Home() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <>
    <small>@{session.login}</small>
    <h1>Мои раздачи</h1>
    <p>Пока нет раздач для разбора.</p>
    <form action="/auth/logout" method="post"><button>Выйти</button></form>
  </>;
}
