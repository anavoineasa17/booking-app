import Topbar from "../components/Topbar";

export default function App() {
  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-2xl font-semibold">Welcome</h1>
        <p className="mt-2 text-gray-600">
          Manage venues, rooms, events, bookings, tags, images, and users.
        </p>
      </main>
    </div>
  );
}
