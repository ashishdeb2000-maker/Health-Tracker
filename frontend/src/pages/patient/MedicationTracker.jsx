import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Pill, CheckCircle2, ArrowLeft, Calendar, BarChart3, AlertCircle } from 'lucide-react';
import { getCurrentUser } from '../../utils/auth';

const MedicationTracker = () => {
    const user = getCurrentUser();
    const [dailyMeds, setDailyMeds] = useState([]);
    const [compliance, setCompliance] = useState(0);

    useEffect(() => {
        // Extract meds from records in localStorage
        const savedRecords = JSON.parse(localStorage.getItem(`records_${user?.email}`) || '[]');
        const extracted = [];
        savedRecords.forEach(record => {
            (record.medicines || []).forEach(med => {
                // Only daily frequency meds for the tracker
                if (med.frequency.toLowerCase().includes('daily')) {
                    extracted.push({
                        ...med,
                        recordId: record.id,
                        taken: false,
                        id: `${record.id}-${med.name}`
                    });
                }
            });
        });

        // De-duplicate by name for daily tracker
        const uniqueMeds = [];
        const map = new Map();
        for (const item of extracted) {
            if (!map.has(item.name)) {
                map.set(item.name, true);
                uniqueMeds.push(item);
            }
        }

        setDailyMeds(uniqueMeds);
    }, [user]);

    const toggleTaken = (id) => {
        setDailyMeds(prev => {
            const updated = prev.map(med => med.id === id ? { ...med, taken: !med.taken } : med);
            const takenCount = updated.filter(m => m.taken).length;
            setCompliance(updated.length > 0 ? Math.round((takenCount / updated.length) * 100) : 0);
            return updated;
        });
    };

    return (
        <div className="space-y-10 animate-fade-in">
            <Link to="/patient" className="inline-flex items-center px-5 py-2.5 glass-card rounded-2xl text-indigo-400 hover:text-indigo-300 font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 group border-white/5">
                <ArrowLeft size={16} className="mr-3 group-hover:-translate-x-1 transition-transform" />
                Portal Dashboard
            </Link>

            <div className="flex flex-col items-center text-center mb-10">
                <div className="bg-gradient-to-tr from-rose-500 to-orange-500 p-5 rounded-[2rem] text-white shadow-2xl mb-6">
                    <Clock size={48} />
                </div>
                <h1 className="text-4xl font-black text-white tracking-tight leading-none mb-4">Intake Intelligence</h1>
                <p className="text-slate-400 font-medium text-lg max-w-xl">Synchronize your daily medication intake with your intelligence history.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
                    <div className="glass-card rounded-[2.5rem] border-white/5 overflow-hidden">
                        <div className="px-10 py-8 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-black text-white tracking-tight">Today's Schedule</h2>
                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                                    {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                                </p>
                            </div>
                        </div>

                        <div className="p-10 space-y-6">
                            {dailyMeds.length > 0 ? (
                                dailyMeds.map((med) => (
                                    <div
                                        key={med.id}
                                        onClick={() => toggleTaken(med.id)}
                                        className={`p-6 rounded-[2rem] border transition-all cursor-pointer group flex items-center justify-between ${med.taken
                                                ? 'bg-emerald-500/10 border-emerald-500/20'
                                                : 'bg-white/5 border-white/5 hover:border-white/10'
                                            }`}
                                    >
                                        <div className="flex items-center space-x-6">
                                            <div className={`p-4 rounded-2xl transition-all ${med.taken ? 'bg-emerald-500 text-white' : 'bg-rose-500/10 text-rose-400'
                                                }`}>
                                                <Pill size={24} className={med.taken ? '' : 'group-hover:rotate-12 transition-transform'} />
                                            </div>
                                            <div>
                                                <h3 className={`text-xl font-black transition-all ${med.taken ? 'text-emerald-400' : 'text-white'}`}>
                                                    {med.name}
                                                </h3>
                                                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                                                    {med.dosage} • {med.frequency}
                                                </p>
                                            </div>
                                        </div>
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${med.taken ? 'bg-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-white/5'
                                            }`}>
                                            {med.taken && <CheckCircle2 size={24} className="text-white" />}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="py-20 text-center text-slate-500">
                                    <AlertCircle size={48} className="mx-auto mb-4 text-slate-700" />
                                    <p className="text-lg font-bold">No daily medications found.</p>
                                    <p className="text-xs uppercase tracking-widest font-black mt-2">Upload a prescription to populate your tracker.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-8">
                    <div className="glass-card rounded-[2.5rem] p-8 border-white/5 relative overflow-hidden bg-gradient-to-br from-rose-500/10 to-orange-500/10">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2"></div>
                        <h2 className="text-2xl font-black text-white tracking-tight mb-8">Intelligence Compliance</h2>

                        <div className="flex flex-col items-center justify-center py-10 space-y-6">
                            <div className="relative w-48 h-48 flex items-center justify-center">
                                <svg className="w-full h-full transform -rotate-90">
                                    <circle
                                        cx="96" cy="96" r="88"
                                        stroke="currentColor" strokeWidth="12" fill="transparent"
                                        className="text-white/5"
                                    />
                                    <circle
                                        cx="96" cy="96" r="88"
                                        stroke="currentColor" strokeWidth="12" fill="transparent"
                                        strokeDasharray={552.92}
                                        strokeDashoffset={552.92 - (552.92 * compliance) / 100}
                                        className="text-rose-500 transition-all duration-1000 ease-out"
                                        strokeLinecap="round"
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-5xl font-black text-white">{compliance}%</span>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 mt-2">Daily Intake</span>
                                </div>
                            </div>
                            <p className="text-center text-slate-400 text-sm font-medium">
                                {compliance === 100 ? "Perfect intelligence synchronization!" : "Keep up with your scheduled compounds."}
                            </p>
                        </div>
                    </div>

                    <div className="glass-card rounded-[2.5rem] p-8 border-white/5">
                        <h3 className="text-lg font-black text-white mb-6 uppercase tracking-widest flex items-center">
                            <BarChart3 className="mr-3 text-rose-400" size={18} />
                            Intake Analytics
                        </h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center text-xs font-bold font-black">
                                <span className="text-slate-500 uppercase tracking-widest">Weekly Streak</span>
                                <span className="text-white">4 Days</span>
                            </div>
                            <div className="flex justify-between items-center text-xs font-bold font-black">
                                <span className="text-slate-500 uppercase tracking-widest">Total Doses</span>
                                <span className="text-white">124</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MedicationTracker;
