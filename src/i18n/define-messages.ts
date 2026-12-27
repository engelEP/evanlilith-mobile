/** The Spanish texts as a shape: any string where they have a string. */
type Widen<T> = {
  [K in keyof T]: T[K] extends string ? string : Widen<T[K]>;
};

interface MessageTree {
  readonly [key: string]: string | MessageTree;
}

interface Translated<Es, En> {
  es: Es;
  en: En;
}

/** A missing or extra English key does not compile. */
export function defineMessages<const T extends MessageTree>(
  messages: Translated<T, Widen<NoInfer<T>>>,
): Translated<Widen<T>, Widen<T>>;
export function defineMessages(messages: Translated<unknown, unknown>) {
  return messages;
}
