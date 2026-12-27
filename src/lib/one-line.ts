/** The contract refuses line breaks and other control characters. */
export const oneLine = (text: string): string => text.replace(/\p{Cc}+/gu, " ");
