import { toast } from "sonner";

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Copied “${text}”`);
  } catch {
    toast.error("Copying is not available in this browser.");
  }
}
