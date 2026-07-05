import { Dashboard } from "./components/Dashboard";

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-start">
      {/* Top ambient glow bar */}
      <div className="h-1 bg-gradient-to-r from-orange-500 via-rose-500 to-cyan-500 w-full"></div>
      
      {/* App Body */}
      <main className="flex-1 py-6 px-4 md:px-8">
        <Dashboard />
      </main>
    </div>
  );
}
