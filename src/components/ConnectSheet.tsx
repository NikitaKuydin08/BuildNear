"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { sendIntroFromSheet } from "@/app/inbox/actions";
import { Avatar } from "@/components/Avatar";
import { Icon, btnPrimary, firstName } from "@/components/ui";
import { T, useT } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { INTRO_MAX } from "@/lib/intro-draft";
import { SheetMotion } from "@/lib/sheet-motion";

const PICTURE = 48;
// A double tap on "Let's connect" lands on "Send introduction", which grows out of it. Ignore that second tap.
const ARM_MS = 500;

type Props = { toUserId: string; name: string; photoAt?: Date | null; draft: string; back: string };

// "Let's connect" grows into a sheet where you write your introduction, so the person never leaves the screen.
// Before JavaScript loads, or in a new tab, the same link opens the full intro page instead.
export function ConnectSheet({ toUserId, name, photoAt, draft, back }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(draft);
  const [failed, setFailed] = useState<"words" | "error" | null>(null);
  const [sending, startSending] = useTransition();
  const titleId = useId();
  const leadId = useId();

  const trigger = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLFormElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const buttonFill = useRef<HTMLSpanElement>(null);
  const labelBefore = useRef<HTMLSpanElement>(null);
  const labelAfter = useRef<HTMLSpanElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const traveller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const motion = useRef<SheetMotion | null>(null);
  const byKeyboard = useRef(false);
  const openedAt = useRef(0);
  // True while the sheet has its own history entry, so the phone's Back closes the sheet and not the page.
  const hasEntry = useRef(false);
  const grab = useRef<{ y: number; lastY: number; lastT: number; speed: number } | null>(null);

  const t = useT();
  const them = firstName(name);

  function show(e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !("showModal" in HTMLDialogElement.prototype)) return;
    e.preventDefault();
    if (open) return;
    byKeyboard.current = e.detail === 0;
    openedAt.current = performance.now();
    window.history.pushState(null, "", window.location.href);
    hasEntry.current = true;
    setFailed(null);
    setOpen(true);
  }

  function dismiss() {
    if (sending) return;
    if (hasEntry.current) {
      hasEntry.current = false;
      window.history.back();
    }
    motion.current?.close();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const d = dialog.current!;
    const link = trigger.current!;
    const root = document.documentElement;
    const vv = window.visualViewport;

    d.showModal();
    // Touch: focus the title, so the keyboard doesn't jump up over the sheet. Keyboard: straight into the note.
    if (byKeyboard.current) {
      field.current!.focus({ preventScroll: true });
      field.current!.setSelectionRange(field.current!.value.length, field.current!.value.length);
    } else {
      heading.current!.focus({ preventScroll: true });
    }
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";

    const fit = () => {
      d.style.setProperty("--keyboard", `${vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0}px`);
      d.style.setProperty("--visible", `${vv ? vv.height : window.innerHeight}px`);
    };
    fit();

    const m = new SheetMotion(
      {
        trigger: link,
        scrim: scrim.current!,
        surface: surface.current!,
        content: content.current!,
        button: button.current!,
        buttonFill: buttonFill.current!,
        labelBefore: labelBefore.current!,
        labelAfter: labelAfter.current!,
        slot: slot.current!,
        traveller: traveller.current!,
        // The nearest one: other screens stay in the document, hidden, after you leave them.
        source: link.closest("main, body")?.querySelector<HTMLElement>(`[data-person-picture="${toUserId}"]`) ?? null,
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      () => setOpen(false),
    );
    motion.current = m;

    const onResize = () => {
      fit();
      m.measure();
    };
    const onBack = () => {
      if (!hasEntry.current) return;
      hasEntry.current = false;
      m.close();
    };
    vv?.addEventListener("resize", onResize);
    vv?.addEventListener("scroll", onResize);
    window.addEventListener("resize", onResize);
    window.addEventListener("popstate", onBack);

    return () => {
      vv?.removeEventListener("resize", onResize);
      vv?.removeEventListener("scroll", onResize);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("popstate", onBack);
      m.destroy();
      motion.current = null;
      root.style.overflow = overflow;
      d.close();
      link.focus({ preventScroll: true });
    };
  }, [open, toUserId]);

  // Next.js hides pages you leave instead of removing them, so close the sheet for when you come back.
  useLayoutEffect(
    () => () => {
      hasEntry.current = false;
      setOpen(false);
    },
    [],
  );

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || motion.current?.closing || performance.now() - openedAt.current < ARM_MS) return;
    const data = new FormData(e.currentTarget);
    setFailed(null);
    startSending(async () => {
      try {
        if ((await sendIntroFromSheet(data)) === "words") setFailed("words");
      } catch (err) {
        unstable_rethrow(err); // the redirect to "Introduction sent"
        setFailed("error");
      }
    });
  }

  function grabStart(e: React.PointerEvent) {
    if (sending || motion.current?.closing || (e.target as Element).closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { y: e.clientY, lastY: e.clientY, lastT: e.timeStamp, speed: 0 };
  }

  function grabMove(e: React.PointerEvent) {
    const g = grab.current;
    if (!g) return;
    const dt = e.timeStamp - g.lastT;
    if (dt > 0) g.speed = ((e.clientY - g.lastY) / dt) * 1000;
    g.lastY = e.clientY;
    g.lastT = e.timeStamp;
    motion.current?.drag(e.clientY - g.y);
  }

  function grabEnd(e: React.PointerEvent) {
    const g = grab.current;
    if (!g) return;
    grab.current = null;
    const held = e.timeStamp - g.lastT > 80;
    const speed = held ? 0 : g.speed;
    const far = g.lastY - g.y > 90;
    motion.current?.release(speed);
    if (e.type === "pointerup" && (far || speed > 600)) dismiss();
  }

  return (
    <>
      <Link
        ref={trigger}
        href={`/people/${toUserId}/intro?back=${encodeURIComponent(back)}`}
        className={btnPrimary}
        aria-haspopup="dialog"
        onClick={show}
      >
        <Icon name="plus" size={20} /> <T>Let’s connect</T>
      </Link>

      {open && (
        <dialog
          ref={dialog}
          aria-labelledby={titleId}
          aria-describedby={leadId}
          className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
        >
          <div ref={scrim} className="absolute inset-0 bg-black/35 dark:bg-black/60" onClick={dismiss} />

          <form
            ref={surface}
            onSubmit={submit}
            className="absolute inset-x-3 bottom-[calc(0.75rem+max(var(--keyboard),env(safe-area-inset-bottom)))] mx-auto flex max-h-[calc(var(--visible)-1.5rem-env(safe-area-inset-top))] max-w-[424px] flex-col rounded-[22px] bg-card"
          >
            <input type="hidden" name="toUserId" value={toUserId} />
            <input type="hidden" name="back" value={`/people/${toUserId}/sent?back=${encodeURIComponent(back)}`} />
            <input type="hidden" name="replace" value="1" />

            <div ref={content} className="flex min-h-0 flex-col">
              <div
                className="shrink-0 cursor-grab touch-none select-none px-5 active:cursor-grabbing"
                onPointerDown={grabStart}
                onPointerMove={grabMove}
                onPointerUp={grabEnd}
                onPointerCancel={grabEnd}
              >
                <span aria-hidden className="mx-auto mt-2.5 block h-1 w-9 rounded-full bg-line" />
                <div className="mt-3 flex items-center gap-3">
                  <div ref={slot}>
                    <Avatar userId={toUserId} name={name} photoAt={photoAt} size={PICTURE} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 id={titleId} ref={heading} tabIndex={-1} className="break-words text-[19px] font-semibold leading-[24px] tracking-[-0.3px] outline-none">
                      <T values={{ name: them }}>{"Say hello to {name}."}</T>
                    </h2>
                    <p id={leadId} className="mt-0.5 text-balance text-[13px] leading-[18px] text-muted">
                      <T>Start with something you have in common.</T>
                    </p>
                  </div>
                  <button type="button" onClick={dismiss} aria-label={t("Close")} className="-mr-2 flex size-11 shrink-0 items-center justify-center self-start rounded-[12px] text-muted hover:bg-soft">
                    <Icon name="x" size={20} />
                  </button>
                </div>
              </div>

              <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-4">
                <textarea
                  ref={field}
                  name="message"
                  aria-label={t("Your introduction")}
                  maxLength={INTRO_MAX}
                  rows={4}
                  value={text}
                  readOnly={sending}
                  onChange={(e) => setText(e.target.value)}
                  className="block w-full resize-none rounded-[16px] border border-line bg-soft p-4 text-[16px] leading-[22px] text-ink focus-visible:outline-offset-[-2px]"
                />
                <p className="mt-2 flex justify-between gap-3 text-[11px] leading-[16px] text-muted">
                  <span><T>Your contacts stay hidden until they accept.</T></span>
                  <span className="shrink-0 tabular-nums">
                    {text.length} / {INTRO_MAX}
                  </span>
                </p>
                <p role="alert" className="text-[13px] font-medium leading-[19px] text-ink">
                  {failed && (
                    <span className="mt-3 block rounded-[12px] bg-gold px-3.5 py-2.5">
                      <T>{failed === "words" ? msg("Not sent: your note contains words that are not allowed here.") : msg("That didn’t send. Your note is still here, so try again.")}</T>
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="shrink-0 px-5 pb-5 pt-4">
              {/* aria-disabled instead of disabled, so keyboard focus isn't lost while it sends. */}
              <button ref={button} type="submit" aria-disabled={sending} className="relative grid min-h-[52px] w-full place-items-center rounded-[14px] text-[15px] font-semibold text-[#202127] hover:brightness-[.97]">
                <span ref={buttonFill} aria-hidden className="absolute inset-0 rounded-[14px] bg-yellow" />
                <span ref={labelBefore} aria-hidden className="relative col-start-1 row-start-1 flex items-center gap-2 whitespace-nowrap">
                  <Icon name="plus" size={20} /> <T>Let’s connect</T>
                </span>
                <span ref={labelAfter} className="relative col-start-1 row-start-1 whitespace-nowrap">
                  <T>{sending ? msg("Sending…") : msg("Send introduction")}</T>
                </span>
              </button>
            </div>
          </form>

          <div ref={traveller} aria-hidden className="pointer-events-none absolute left-0 top-0 origin-top-left">
            <Avatar userId={toUserId} name={name} photoAt={photoAt} size={PICTURE} />
          </div>
        </dialog>
      )}
    </>
  );
}
