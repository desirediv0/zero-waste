
export default function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-gray-200 bg-white px-8">

      <div>
        <h2 className="text-lg font-semibold text-gray-800">
          Zero Waste Management
        </h2>
        <p className="text-xs text-gray-500">
          Manage your recycling business
        </p>
      </div>

      <div className="flex items-center gap-4">

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-full p-3 text-gray-500 hover:bg-gray-100"
        >
          <span className="text-xl">♧</span>
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500"></span>
        </button>

        <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 font-bold text-green-800">
            A
          </div>

          <div>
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
