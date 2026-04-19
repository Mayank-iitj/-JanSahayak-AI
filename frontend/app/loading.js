export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="glass-panel rounded-[2rem] p-8">
        <div className="h-5 w-40 rounded-full bg-white/10" />
        <div className="mt-5 h-14 w-3/4 rounded-3xl bg-white/10" />
        <div className="mt-4 h-5 w-1/2 rounded-full bg-white/10" />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="glass-panel rounded-[1.75rem] p-6">
            <div className="h-4 w-28 rounded-full bg-white/10" />
            <div className="mt-5 h-24 rounded-3xl bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}