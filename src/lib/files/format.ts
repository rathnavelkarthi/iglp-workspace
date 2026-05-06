export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function fileIconHint(mime: string | null | undefined): string {
  if (!mime) return "📄";
  if (mime.startsWith("image/")) return "🖼️";
  if (mime === "application/pdf") return "📕";
  if (mime.includes("zip")) return "🗜️";
  if (mime.includes("wordprocessing") || mime === "application/msword") return "📝";
  if (mime.includes("spreadsheet") || mime === "application/vnd.ms-excel") return "📊";
  if (mime === "text/markdown" || mime === "text/plain") return "📄";
  return "📄";
}
