
export default function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 flex min-h-20 w-full items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 pl-16 sm:px-6 sm:pl-16 md:px-8">

      {/* Page Title */}
      <div className="min-w-0">
        <h2 className="truncate text-base font-semibold text-gray-800 sm:text-lg">
          Zero Waste Management
        </h2>

        <p className="hidden text-xs text-gray-500 sm:block">
          Manage your recycling business
        </p>
      </div>

      {/* Header Actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">

        {/* Notifications */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-full p-2 text-gray-500 transition hover:bg-gray-100 sm:p-3"
        >
          <span className="text-lg sm:text-xl">♧</span>

          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 sm:right-2 sm:top-2"></span>
        </button>

        {/* Administrator Profile */}
        <div className="flex items-center gap-2 border-l border-gray-200 pl-2 sm:gap-3 sm:pl-4">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800 sm:h-10 sm:w-10">
            A
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-gray-800">
              Administrator
            </p>

            <p className="text-xs text-gray-500">
              Super Admin
            </p>
          </div>

        </div>
      </div>
    </header>
  );
}
