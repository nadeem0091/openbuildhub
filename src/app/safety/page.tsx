import type { Metadata } from "next";
import { Ban, CloudUpload, Eye, FileSearch, Fingerprint, Flag, Lock, ScanLine, ShieldCheck, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Safety & scanning", description: "How OpenBuild Hub checks every hosted file before anyone can download it." };

const pipeline = [
  { icon: CloudUpload, title: "Uploaded to quarantine", body: "Files land in a private, locked area with a random name. Nobody can download them, not even the maker." },
  { icon: Fingerprint, title: "Fingerprinted", body: "We compute a SHA-256 hash. If it matches a file we blocked before, it is rejected at once." },
  { icon: FileSearch, title: "Checked for what it really is", body: "The file’s contents must match its type. Archives are opened safely and checked for hidden programs and zip bombs." },
  { icon: ScanLine, title: "Scanned", body: "ClamAV scans it. VirusTotal is asked whether 70+ engines know the file’s hash. The file itself is never uploaded there without the maker’s consent." },
  { icon: Lock, title: "Signer checked", body: "Windows programs are checked for a valid code signature. Android APKs must keep the same signing key as earlier versions." },
  { icon: UserCheck, title: "Reviewed", body: "New makers’ uploads are reviewed by a moderator. Trusted makers can publish clean scans directly, with random spot checks." },
  { icon: ShieldCheck, title: "Published", body: "Only now is the file copied to the download area. Downloads use short-lived private links." },
];

export default function SafetyPage() {
  return (
    <>
      <PageHeader title="Safety & scanning" intro="Every file we host passes the same checks, and every result is shown on its page. Scanning lowers the risk a lot; it cannot remove it completely. Here is exactly what happens." />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-[27px] before:top-6 before:w-px before:bg-[linear-gradient(180deg,var(--border-strong),var(--accent-emerald))]">
          {pipeline.map((s, i) => (
            <li key={s.title} className="relative flex gap-5">
              <span className={`relative z-10 grid size-14 shrink-0 place-items-center rounded-full border bg-surface ${i === pipeline.length - 1 ? "border-emerald text-emerald shadow-[0_0_24px_-6px_var(--accent-emerald)]" : "border-line-strong text-ink-2"}`}>
                <s.icon className="size-5" aria-hidden />
              </span>
              <div className="flex-1 rounded-lg elev-1 p-4">
                <p className="font-medium text-ink">
                  <span className="text-ink-muted tabular">{i + 1}.</span> {s.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <section id="guidelines" className="mt-16 scroll-mt-24">
          <h2 className="font-display text-2xl font-semibold text-ink">What is never allowed</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {["Cracked, modded or pirated software", "Keygens and licence bypasses", "Malware, stalkerware or data theft", "Gambling and adult content", "Impersonating other brands", "Spam and fake reviews"].map((r) => (
              <li key={r} className="flex items-center gap-3 rounded-md border border-line px-3 py-2.5 text-sm text-ink">
                <Ban className="size-4 shrink-0 text-ruby" aria-hidden /> {r}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-2">Repeat violators are banned and their files’ hashes are blocked.</p>
        </section>

        <section id="report" className="mt-16 grid scroll-mt-24 gap-4 sm:grid-cols-2">
          <div className="rounded-xl elev-2 p-6">
            <Flag className="size-5 text-ruby" aria-hidden />
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">Report a problem</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">Every page has a Report link. Choose malware, copyright, scam, spam or harassment. Three malware reports from trusted members hide a file until a moderator checks it.</p>
          </div>
          <div className="rounded-xl elev-2 p-6">
            <Eye className="size-5 text-primary" aria-hidden />
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">Your privacy</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">We don’t store your IP address. Download counts use a salted fingerprint that is deleted after 30 days. You can export or delete your account at any time.</p>
          </div>
        </section>
      </div>
    </>
  );
}
