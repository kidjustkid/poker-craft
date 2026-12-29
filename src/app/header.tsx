import { ImportButton } from "./import-button";
export function Header({ login }: { login?: string }) {
  return (
    <header>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="currentColor" d="M16 1C12 7 2 12 2 19a7 7 0 0 0 12 4.9Q13 28 10 30h12q-3-2-4-6.1A7 7 0 0 0 30 19C30 12 20 7 16 1Z"/>
      </svg>
      Poker Craft
      {login && (
        <div className="account">
          <ImportButton />
          <form action="/auth/logout" method="post">
            <small title={login}>@{login}</small>
            <button type="submit" aria-label="Sign out" title="Sign out">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
                strokeLinejoin="round" aria-hidden="true">
                <path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </header>
  );
}
