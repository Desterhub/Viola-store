export default function StoreLoading() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12 animate-pulse space-y-8">
      <div className="h-44 sm:h-64 rounded-2xl bg-[#F3EFE7]" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="h-64 rounded-2xl bg-[#F9F7F3]" />
        <div className="h-64 rounded-2xl bg-[#F9F7F3]" />
        <div className="h-64 rounded-2xl bg-[#F9F7F3] hidden sm:block" />
        <div className="h-64 rounded-2xl bg-[#F9F7F3] hidden sm:block" />
      </div>
    </div>
  );
}
