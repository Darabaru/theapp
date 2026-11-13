export const PASSWORD_HELP = '8–15 karakter, minimal satu huruf besar, satu huruf kecil, satu angka, dan satu tanda baca.';

const PUNCTUATION = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";

export function passwordPolicyError(password:string):string|null {
  if (password.length < 8 || password.length > 15) return 'Kata sandi harus 8–15 karakter.';
  if (!/[A-Z]/.test(password)) return 'Tambahkan setidaknya satu huruf besar.';
  if (!/[a-z]/.test(password)) return 'Tambahkan setidaknya satu huruf kecil.';
  if (!/[0-9]/.test(password)) return 'Tambahkan setidaknya satu angka.';
  if (![...password].some(character=>PUNCTUATION.includes(character))) return 'Tambahkan setidaknya satu tanda baca.';
  return null;
}
