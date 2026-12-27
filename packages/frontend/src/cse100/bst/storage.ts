const storeKey = 'cse100:bst:1:';
export function readBst(key: string) {
  try {
    return localStorage.getItem(storeKey + key);
  } catch {
    return null;
  }
}
export function writeBst(key: string, value: string) {
  try {
    localStorage.setItem(storeKey + key, value);
  } catch {
    /* storage disabled */
  }
}
