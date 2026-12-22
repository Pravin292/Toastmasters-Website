/** Session storage that never throws (private windows and blocked storage just behave as "not seen"). */
export const session = {
  get(key: string) {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      /* storage unavailable: the intro simply plays again next time */
    }
  },
};
