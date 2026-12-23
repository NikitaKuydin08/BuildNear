import type { Translate } from "@/i18n/core";

// Longest note that can go with an introduction. Enforced again on the server in sendIntro.
export const INTRO_MAX = 200;

// A starting point, not a template to send as is: it uses what the two profiles really say.
export function introDraft(t: Translate, { them, myStack, project }: { them: string; myStack?: string; project?: string }) {
  return [
    t("Hey {name}!", { name: them }),
    myStack ? t("I’m building with {stack}.", { stack: myStack }) : "",
    project ? t("I’d love to hear about {project}.", { project }) : t("I’d love to hear about your project."),
    t("Want to compare notes?"),
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, INTRO_MAX);
}
