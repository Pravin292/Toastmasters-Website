/** Test hook only: automated tests set this in sessionStorage to jump straight to the app. */
export const SKIP_KEY = 'tm-skip-welcome';

/** The welcome plays every time the site is opened (each visit and each reload), before the login page. */
export function shouldShowWelcome(): boolean {
  try {
    return sessionStorage.getItem(SKIP_KEY) !== '1';
  } catch {
    return true;
  }
}
