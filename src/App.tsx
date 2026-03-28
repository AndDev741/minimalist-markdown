function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <aside className="w-60 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)]">
        <p className="p-4 text-sm text-[var(--text-muted)]">Sidebar</p>
      </aside>
      <main className="flex-1 overflow-auto">
        <p className="p-8 text-[var(--text-secondary)]">Editor area</p>
      </main>
    </div>
  );
}

export default App;
