/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  Activity, 
  Clock, 
  Package, 
  FileText, 
  LayoutDashboard, 
  HeartPulse,
  Menu,
  X,
  ShieldCheck
} from 'lucide-react';
import VitalsTracker from './components/VitalsTracker';
import TaskManager from './components/TaskManager';
import InventoryList from './components/InventoryList';
import CareNotes from './components/CareNotes';
import HomeDashboard from './components/HomeDashboard';
import { cn } from './lib/utils';

type Tab = 'dashboard' | 'vitals' | 'tasks' | 'inventory' | 'notes';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Home', icon: LayoutDashboard },
    { id: 'vitals' as Tab, label: 'Vitals', icon: Activity },
    { id: 'tasks' as Tab, label: 'Tasks', icon: Clock },
    { id: 'inventory' as Tab, label: 'Inventory', icon: Package },
    { id: 'notes' as Tab, label: 'Notes', icon: FileText },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <HomeDashboard setActiveTab={setActiveTab} />;
      case 'vitals': return <VitalsTracker />;
      case 'tasks': return <TaskManager />;
      case 'inventory': return <InventoryList />;
      case 'notes': return <CareNotes />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-24">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
              <HeartPulse size={22} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-slate-900">Upong App</h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">Clinical System</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-full border border-slate-100">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-tight">Active</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4 pt-6">
        <header className="mb-6 px-2">
          <h2 className="text-2xl font-black text-slate-900 tracking-tighter">
            {tabs.find(t => t.id === activeTab)?.label}
          </h2>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">
            {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' })}
          </p>
        </header>

        <section className="space-y-8">
          {renderContent()}
        </section>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg bg-slate-900/95 backdrop-blur-md rounded-2xl p-1.5 flex items-center justify-between shadow-2xl z-50">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 flex-1 py-2 rounded-2xl transition-all duration-300",
              activeTab === tab.id 
                ? "bg-white text-slate-900 shadow-xl" 
                : "text-slate-400 hover:text-white"
            )}
          >
            <tab.icon size={18} strokeWidth={activeTab === tab.id ? 3 : 2} />
            <span className="text-[10px] font-black uppercase tracking-tight">
              {tab.label}
            </span>
          </button>
        ))}
      </nav>
    </div>
  );
}

