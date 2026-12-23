"use client";

// Marks each part once its entrance has played (room.css turns the animation off for it).
// Next.js hides a page you leave and shows it again on Back, which would otherwise replay everything.
export function Settle({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={className} onAnimationEnd={(e) => (e.target as HTMLElement).setAttribute("data-settled", "")}>
      {children}
    </div>
  );
}
