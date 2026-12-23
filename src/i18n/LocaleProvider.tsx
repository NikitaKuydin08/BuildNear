import { LocaleContext } from "./client";
import { loadDictionary } from "./core";
import { getLocale } from "./server";

// Wraps the whole app once, in the root layout. Pages stay prerenderable: only this component reads the request.
export async function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return <LocaleContext locale={locale} dict={await loadDictionary(locale)}>{children}</LocaleContext>;
}
