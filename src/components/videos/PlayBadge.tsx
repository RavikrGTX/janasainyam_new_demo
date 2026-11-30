/** YouTube-style red play button drawn over video thumbnails. */
export default function PlayBadge({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const box = size === "lg" ? "h-14 w-20 rounded-2xl" : size === "sm" ? "h-7 w-10 rounded-lg" : "h-10 w-14 rounded-xl";
  const icon = size === "lg" ? "size-7" : size === "sm" ? "size-3.5" : "size-5";
  return (
    <span
      className={`${box} grid place-items-center bg-[#ff0000] text-white shadow-lg transition-transform duration-200 group-hover:scale-110`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className={`${icon} translate-x-px`} fill="currentColor">
        <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.03-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
      </svg>
    </span>
  );
}
