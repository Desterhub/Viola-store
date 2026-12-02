export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-6 w-44 rounded-lg bg-[#EBE5DB]" />
        <div className="h-3.5 w-72 rounded-lg bg-[#F3EFE7]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-28 rounded-2xl bg-white border border-[#EBE5DB]" />
        <div className="h-28 rounded-2xl bg-white border border-[#EBE5DB]" />
        <div className="h-28 rounded-2xl bg-white border border-[#EBE5DB]" />
        <div className="h-28 rounded-2xl bg-white border border-[#EBE5DB]" />
      </div>
      <div className="h-72 rounded-2xl bg-white border border-[#EBE5DB]" />
    </div>
  );
}
