import { EmptyState } from "@/components/brand"

/** Temporary stand-in for pages that later phases build. Remove each one as its page lands. */
export function PhasePlaceholder({ title, phase }: { title: string; phase: number }) {
  return (
    <div className="card-brand">
      <EmptyState
        title={title}
        description={`এই পেজটি ফেজ ${["০", "১", "২", "৩", "৪", "৫", "৬"][phase]}-এ তৈরি হবে। এখানে এখন শুধু লেআউটটা দেখা যাচ্ছে।`}
      />
    </div>
  )
}
