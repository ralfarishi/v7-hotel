/**
 * Generates a unique, secure booking reference string in the format HTL-XXXXXXXX.
 * Uses 8 random uppercase alphanumeric characters.
 */
export const generateBookingRef = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const array = new Uint8Array(8);

  const cryptoObj = typeof window !== "undefined" ? window.crypto : (globalThis.crypto as unknown as Crypto);
  if (cryptoObj) {
    cryptoObj.getRandomValues(array);
  } else {
    for (let i = 0; i < 8; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }

  let result = "HTL-";
  for (let i = 0; i < 8; i++) {
    result += chars[array[i] % chars.length];
  }
  return result;
};
