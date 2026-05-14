import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, limit, where } from 'firebase/firestore';
import { Task, Supply, Frequency, VitalLog } from '../types';
import { Clock, AlertTriangle, CheckCircle2, ChevronRight, Package, ArrowRight, Activity } from 'lucide-react';
import { cn } from '../lib/utils';
import { format, isToday } from 'date-fns';
import { LineChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart } from 'recharts';

export default function HomeDashboard({ setActiveTab }: { setActiveTab: (tab: any) => void }) {
  const [nextTasks, setNextTasks] = useState<Task[]>([]);
  const [lowStocks, setLowStocks] = useState<Supply[]>([]);
  const [vitals, setVitals] = useState<VitalLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch next 3 tasks
    const tasksQuery = query(collection(db, 'tasks'), orderBy('time', 'asc'));
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      const allTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
      const pending = allTasks.filter(task => {
        if (!task.isCompleted) return true;
        if (task.frequency === Frequency.DAILY && task.lastCompletedDate) {
          return !isToday(new Date(task.lastCompletedDate));
        }
        return false;
      }).slice(0, 3);
      setNextTasks(pending);
      setLoading(false);
    });

    // Fetch low stocks
    const inventoryQuery = query(collection(db, 'inventory'));
    const unsubscribeInventory = onSnapshot(inventoryQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supply));
      const low = items.filter(item => item.quantity <= item.minThreshold);
      setLowStocks(low);
    });

    // Fetch vitals for trend
    const vitalsQuery = query(collection(db, 'vitals'), orderBy('timestamp', 'desc'), limit(10));
    const unsubscribeVitals = onSnapshot(vitalsQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as VitalLog));
      setVitals(data.reverse());
    });

    return () => {
      unsubscribeTasks();
      unsubscribeInventory();
      unsubscribeVitals();
    };
  }, []);

  const chartData = vitals.map(v => {
    const [sys, dia] = v.bloodPressure.split('/').map(Number);
    return {
      time: format(new Date(v.timestamp), 'HH:mm'),
      hr: v.heartRate,
      temp: v.temperature,
      spo2: v.oxygenSaturation,
      bpRange: [dia || 0, sys || 0]
    };
  });

  if (loading) {
    return <div className="p-8 text-center text-slate-400 animate-pulse font-bold tracking-widest uppercase text-[10px]">Preparing Dashboard...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Assessment Section - Vitals Trend */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
            <Activity className="text-blue-600" size={18} /> Assessment
          </h2>
          <button onClick={() => setActiveTab('vitals')} className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1">
            Trends <ChevronRight size={12} />
          </button>
        </div>
        <div className="bg-white p-4 pt-6 rounded-3xl border border-slate-100 shadow-sm h-64">
          <h3 className="text-[9px] font-black text-slate-300 mb-6 px-2 uppercase tracking-[0.2em]">Clinical Intensity</h3>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700, fill: '#cbd5e1' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: 700, fill: '#cbd5e1' }} />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                itemStyle={{ fontSize: '11px', fontWeight: 'bold' }}
              />
              <Area type="monotone" dataKey="bpRange" fill="#3b82f6" fillOpacity={0.1} stroke="none" name="BP" />
              <Line type="monotone" dataKey="hr" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 2 }} name="Pulse" />
              <Line type="monotone" dataKey="temp" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 2 }} name="Temp" />
              <Line type="monotone" dataKey="spo2" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 2 }} name="O2" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Critical Alerts */}
      {lowStocks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
              <AlertTriangle className="text-rose-500" size={18} /> Critical Alerts
            </h2>
            <button onClick={() => setActiveTab('inventory')} className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-1">
              Restock <ChevronRight size={12} />
            </button>
          </div>
          <div className="bg-rose-50 border border-rose-100 rounded-3xl p-4 space-y-3">
            {lowStocks.map(item => (
              <div key={item.id} className="flex items-center justify-between bg-white p-3 rounded-2xl border border-rose-100/50 shadow-sm shadow-rose-100/50">
                <div className="flex items-center gap-3">
                  <Package size={16} className="text-rose-400" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">{item.name}</p>
                    <p className="text-[10px] text-rose-500 font-black uppercase tracking-widest">Only {item.quantity} {item.unit} remaining</p>
                  </div>
                </div>
                <ArrowRight size={14} className="text-rose-300" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Tasks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-black flex items-center gap-2 uppercase tracking-tight text-slate-800">
            <Clock className="text-blue-600" size={18} /> Next Actions
          </h2>
          <button onClick={() => setActiveTab('tasks')} className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-1">
            Agenda <ChevronRight size={12} />
          </button>
        </div>
        
        <div className="space-y-3">
          {nextTasks.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-100 border-dashed">
              <CheckCircle2 size={32} className="mx-auto mb-3 text-emerald-200" />
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">All clear for now</p>
            </div>
          ) : (
            nextTasks.map(task => (
              <div 
                key={task.id} 
                onClick={() => setActiveTab('tasks')}
                className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 active:scale-95 transition-transform"
              >
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex flex-col items-center justify-center text-blue-600 border border-blue-100 shadow-sm shadow-blue-100">
                  <span className="text-sm font-black leading-none">{task.time.split(':')[0]}</span>
                  <span className="text-[8px] font-bold uppercase">{task.time.split(':')[1]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-black text-slate-900 tracking-tight truncate">{task.title}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Scheduled Log</span>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-200" />
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
