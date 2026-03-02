import React from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, LineChart, FileText, ArrowLeft, TrendingUp, Droplets, Activity, CheckCircle2 } from 'lucide-react';
import { getCurrentUser, getProfile } from '../../utils/auth';
import { useState, useEffect } from 'react';

const LabAnalytics = () => {
    const user = getCurrentUser();
    const [profile, setProfile] = useState(null);

    useEffect(() => {
        const fetchProfile = async () => {
            const data = await getProfile();
            setProfile(data);
        };
        fetchProfile();
    }, []);

    const trends = [
        { label: 'Glucose (Fasting)', value: 92, unit: 'mg/dL', status: 'Normal', change: '-2%', positive: true },
        { label: 'Cholesterol (Total)', value: 185, unit: 'mg/dL', status: 'Optimal', change: '+5%', positive: false },
        { label: 'Hemoglobin A1c', value: 5.4, unit: '%', status: 'Normal', change: '0%', positive: true },
        { label: 'Vitamin D', value: 34, unit: 'ng/mL', status: 'Normal', change: '+12%', positive: true },
    ];

    return (
        <div className="space-y-10 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <Link to="/patient" className="inline-flex items-center px-5 py-2.5 glass-card rounded-2xl text-indigo-400 hover:text-indigo-300 font-black text-xs uppercase tracking-widest transition-all hover:scale-105 active:scale-95 group border-white/5">
                    <ArrowLeft size={16} className="mr-3 group-hover:-translate-x-1 transition-transform" />
                    Portal Dashboard
                </Link>
                <div className="flex space-x-4">
                    <button className="px-6 py-2.5 bg-white/5 border border-white/10 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all">Download Report</button>
                    <button className="px-6 py-2.5 btn-primary-vibrant text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-xl">Detailed Export</button>
                </div>
            </div>

            <div className="flex flex-col items-center text-center mb-10">
                <div className="bg-gradient-to-tr from-blue-500 to-indigo-600 p-5 rounded-[2rem] text-white shadow-2xl mb-6">
                    <TrendingUp size={48} />
                </div>
                <h1 className="text-4xl font-black text-white tracking-tight leading-none mb-4">Laboratory Intelligence</h1>
                <p className="text-slate-400 font-medium text-lg max-w-xl">Deep analytics and trend visualization across your historical medical reports.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {trends.map((item, idx) => (
                    <div key={idx} className="glass-card p-8 rounded-[2rem] border-white/5 group hover:border-blue-500/30 transition-all">
                        <div className="flex justify-between items-start mb-4">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 leading-none">{item.label}</span>
                            <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg border ${item.positive ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                }`}>
                                {item.change}
                            </span>
                        </div>
                        <div className="flex items-end space-x-2 mb-4">
                            <span className="text-3xl font-black text-white leading-none">{item.value}</span>
                            <span className="text-xs font-extrabold text-slate-500 mb-1">{item.unit}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-400">{item.status}</span>
                            <div className="w-16 h-8 flex items-end space-x-1">
                                {[3, 5, 4, 6, 5, 8].map((h, i) => (
                                    <div key={i} className={`flex-1 rounded-full ${item.positive ? 'bg-emerald-500/40' : 'bg-blue-500/40'}`} style={{ height: `${h * 10}%` }}></div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2">
                    <div className="glass-card rounded-[2.5rem] border-white/5 overflow-hidden">
                        <div className="px-10 py-8 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                            <h2 className="text-2xl font-black text-white tracking-tight flex items-center">
                                <BarChart3 className="mr-3 text-blue-400" size={24} />
                                Compound Trends
                            </h2>
                            <div className="flex items-center space-x-4">
                                <span className="text-[10px] font-black uppercase tracking-widest text-blue-400 bg-blue-500/10 px-3 py-1.5 rounded-xl border border-blue-500/20">6-Month View</span>
                            </div>
                        </div>
                        <div className="p-10 h-80 flex items-end space-x-4">
                            {/* Mock Bar Chart */}
                            {[60, 45, 80, 55, 70, 90, 65, 50, 85, 40, 75, 60].map((h, i) => (
                                <div key={i} className="flex-1 flex flex-col items-center group cursor-pointer">
                                    <div
                                        className="w-full bg-gradient-to-t from-blue-600/20 to-indigo-500 rounded-2xl group-hover:to-blue-400 transition-all duration-500 shadow-lg shadow-blue-500/10"
                                        style={{ height: `${h}%` }}
                                    ></div>
                                    <span className="text-[10px] font-black text-slate-500 mt-4 uppercase">M{i + 1}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-10">
                    <div className="glass-card rounded-[2.5rem] p-8 border-white/5">
                        <h2 className="text-2xl font-black text-white tracking-tight mb-8">Intelligence Vitals</h2>
                        <div className="space-y-6">
                            <div className="flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-2xl">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl">
                                        <Activity size={20} />
                                    </div>
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Heart Rate</p>
                                        <p className="text-white font-black text-lg">72 BPM</p>
                                    </div>
                                </div>
                                <TrendingUp size={20} className="text-emerald-400" />
                            </div>

                            <div className="flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-2xl">
                                <div className="flex items-center space-x-4">
                                    <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl">
                                        <Droplets size={20} />
                                    </div>
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Blood Type</p>
                                        <p className="text-white font-black text-lg">{profile?.bloodGroup || 'O Positive'}</p>
                                    </div>
                                </div>
                                <CheckCircle2 size={20} className="text-blue-400" />
                            </div>

                            <div className="p-6 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl mt-8">
                                <p className="text-xs font-bold text-indigo-300 leading-relaxed">
                                    "Your biometrics are within safe margins. Your last integrated report shows a meaningful reduction in LDL cholesterol levels."
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LabAnalytics;
