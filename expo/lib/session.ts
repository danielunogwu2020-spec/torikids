// The one place screens get sign-in from. Phone sign-in is connected in the next step of setup; until then
// nobody is signed in and `signInReady` is false, so the welcome screen says so instead of failing.

export const signInReady: boolean = false;

export interface AppSession {
  user: { id: string; email?: string | null };
}

export function useSession(): { session: AppSession | null; loading: boolean } {
  return { session: null, loading: false };
}

export function signIn(_email: string, _password: string): Promise<void> {
  return Promise.reject(new Error("Sign-in is not connected yet"));
}

export function signUp(_email: string, _password: string): Promise<void> {
  return Promise.reject(new Error("Sign-in is not connected yet"));
}

export function signOut(): Promise<void> {
  return Promise.resolve();
}
