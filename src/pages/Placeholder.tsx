import PageHeader from "@/components/PageHeader";

export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={title} subtitle="Coming up next." />
    </div>
  );
}
