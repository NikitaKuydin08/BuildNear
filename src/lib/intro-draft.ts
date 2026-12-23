// Longest note that can go with an introduction. Enforced again on the server in sendIntro.
export const INTRO_MAX = 200;

// A starting point, not a template to send as is: it uses what the two profiles really say.
export function introDraft({ them, myStack, project }: { them: string; myStack?: string; project?: string }) {
  return [
    `Hey ${them}!`,
    myStack ? `I’m building with ${myStack}.` : "",
    project ? `I’d love to hear about ${project}.` : "I’d love to hear about your project.",
    "Want to compare notes?",
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, INTRO_MAX);
}
