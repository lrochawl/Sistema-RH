import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Search, 
  Bell, 
  Calendar, 
  TrendingUp, 
  UserPlus,
  ChevronRight,
  MoreVertical,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Briefcase,
  GraduationCap,
  CreditCard,
  FileText,
  History,
  BrainCircuit,
  Award
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatCurrency, formatCPF } from './lib/utils';
import { format, differenceInDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';

// --- Types ---
interface Employee {
  id: number;
  name: string;
  cpf: string;
  email: string;
  phone: string;
  status: 'Ativo' | 'Experiência' | 'Desligado';
  position: string;
  department_name: string;
  hire_date: string;
  salary: number;
  profile_score: number;
}

interface TimelineEvent {
  id: number;
  type: string;
  event_date: string;
  title: string;
  description: string;
}

// --- Components ---

const StatusBadge = ({ status }: { status: Employee['status'] }) => {
  const colors = {
    'Ativo': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'Experiência': 'bg-amber-100 text-amber-700 border-amber-200',
    'Desligado': 'bg-rose-100 text-rose-700 border-rose-200'
  };
  const icons = {
    'Ativo': <CheckCircle2 className="w-3 h-3 mr-1" />,
    'Experiência': <Clock className="w-3 h-3 mr-1" />,
    'Desligado': <AlertCircle className="w-3 h-3 mr-1" />
  };

  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border", colors[status])}>
      {icons[status]}
      {status}
    </span>
  );
};

const StatCard = ({ title, value, icon: Icon, trend, color }: any) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className={cn("p-2 rounded-xl", color)}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      {trend && (
        <span className={cn("text-xs font-medium px-2 py-1 rounded-lg", trend > 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
    <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
  </div>
);

const SidebarItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      active 
        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
        : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
    )}
  >
    <Icon className={cn("w-5 h-5", active ? "text-white" : "group-hover:text-indigo-600")} />
    <span className="font-medium">{label}</span>
  </button>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [profileTab, setProfileTab] = useState('personal');
  const [insights, setInsights] = useState<string[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    cpf: '',
    email: '',
    position: '',
    department_id: 1,
    hire_date: new Date().toISOString().split('T')[0],
    status: 'Ativo' as Employee['status'],
    salary: 0
  });

  useEffect(() => {
    fetchStats();
    fetchEmployees();
  }, []);

  const fetchInsights = async (employee: any) => {
    setLoadingInsights(true);
    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(employee)
      });
      const data = await res.json();
      setInsights(data);
    } catch (e) {
      setInsights(["Erro ao gerar insights."]);
    } finally {
      setLoadingInsights(false);
    }
  };

  const fetchStats = async () => {
    const res = await fetch('/api/dashboard/stats');
    const data = await res.json();
    setStats(data);
  };

  const fetchEmployees = async (query = '') => {
    const res = await fetch(`/api/employees${query ? `?search=${query}` : ''}`);
    const data = await res.json();
    setEmployees(data);
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmployee)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchEmployees();
        fetchStats();
        setNewEmployee({
          name: '', cpf: '', email: '', position: '', department_id: 1,
          hire_date: new Date().toISOString().split('T')[0], status: 'Ativo', salary: 0
        });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const openProfile = async (id: number) => {
    const res = await fetch(`/api/employees/${id}`);
    const data = await res.json();
    setSelectedEmployee(data);
    setActiveTab('profile');
    fetchInsights(data);
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col p-6">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <TrendingUp className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">HR Core</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
          />
          <SidebarItem 
            icon={Users} 
            label="Colaboradores" 
            active={activeTab === 'employees'} 
            onClick={() => setActiveTab('employees')}
          />
          <SidebarItem 
            icon={Calendar} 
            label="Calendário" 
            active={activeTab === 'calendar'} 
            onClick={() => setActiveTab('calendar')}
          />
          <SidebarItem 
            icon={Award} 
            label="Competências" 
            active={activeTab === 'skills'} 
            onClick={() => setActiveTab('skills')}
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden">
              <img src="https://picsum.photos/seed/hr/100/100" alt="User" referrerPolicy="no-referrer" />
            </div>
            <div>
              <p className="text-sm font-semibold">Admin RH</p>
              <p className="text-xs text-slate-500">Gestor Master</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-bottom border-slate-200 flex items-center justify-between px-8 shrink-0">
          <form onSubmit={handleSearch} className="relative w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Busca global (Nome, CPF, Cargo)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </form>

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-500 hover:bg-slate-50 rounded-lg relative">
              <Bell className="w-6 h-6" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-100"
            >
              <UserPlus className="w-5 h-5" />
              <span className="font-medium">Novo Colaborador</span>
            </button>
          </div>
        </header>

        {/* Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsModalOpen(false)}
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden"
              >
                <div className="p-8 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-2xl font-bold">Novo Colaborador</h3>
                  <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                    <AlertCircle className="w-6 h-6 rotate-45" />
                  </button>
                </div>
                <form onSubmit={handleAddEmployee} className="p-8 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Nome Completo</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.name}
                        onChange={e => setNewEmployee({...newEmployee, name: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">CPF</label>
                      <input 
                        required
                        type="text" 
                        placeholder="000.000.000-00"
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.cpf}
                        onChange={e => setNewEmployee({...newEmployee, cpf: formatCPF(e.target.value)})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">E-mail</label>
                      <input 
                        required
                        type="email" 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.email}
                        onChange={e => setNewEmployee({...newEmployee, email: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Cargo</label>
                      <input 
                        required
                        type="text" 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.position}
                        onChange={e => setNewEmployee({...newEmployee, position: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Departamento</label>
                      <select 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.department_id}
                        onChange={e => setNewEmployee({...newEmployee, department_id: Number(e.target.value)})}
                      >
                        <option value={1}>TI</option>
                        <option value={2}>RH</option>
                        <option value={3}>Financeiro</option>
                        <option value={4}>Vendas</option>
                        <option value={5}>Operações</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-slate-700">Salário</label>
                      <input 
                        type="number" 
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={newEmployee.salary}
                        onChange={e => setNewEmployee({...newEmployee, salary: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-6 py-2 text-slate-500 font-medium hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      className="px-8 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-colors"
                    >
                      Salvar Colaborador
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {activeTab === 'skills' && (
              <motion.div 
                key="skills-map"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-8"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-3xl font-bold">Mapa de Competências</h2>
                    <p className="text-slate-500 mt-1">Visão geral das habilidades técnicas da empresa.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold mb-6">Distribuição por Nível</h3>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          { name: 'React', level: 4.5 },
                          { name: 'Node.js', level: 3.8 },
                          { name: 'TypeScript', level: 4.2 },
                          { name: 'SQL', level: 3.5 },
                          { name: 'Design', level: 2.9 },
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} />
                          <YAxis axisLine={false} tickLine={false} domain={[0, 5]} />
                          <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none' }} />
                          <Bar dataKey="level" fill="#4f46e5" radius={[4, 4, 0, 0]} barSize={40} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold mb-6">Gaps de Treinamento Identificados</h3>
                    <div className="space-y-4">
                      {[
                        { skill: 'Cloud Computing', gap: 'Alta Prioridade', color: 'text-rose-600 bg-rose-50' },
                        { skill: 'Inglês Técnico', gap: 'Média Prioridade', color: 'text-amber-600 bg-amber-50' },
                        { skill: 'Metodologias Ágeis', gap: 'Baixa Prioridade', color: 'text-emerald-600 bg-emerald-50' },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100">
                          <span className="font-bold text-slate-900">{item.skill}</span>
                          <span className={cn("text-xs font-bold px-3 py-1 rounded-full", item.color)}>
                            {item.gap}
                          </span>
                        </div>
                      ))}
                    </div>
                    <button className="w-full mt-8 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors">
                      Sugerir Plano de Treinamento (IA)
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-3xl font-bold text-slate-900">Bom dia, Admin!</h2>
                    <p className="text-slate-500 mt-1">Aqui está o resumo da sua empresa hoje.</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-500">{format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })}</p>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard 
                    title="Total de Colaboradores" 
                    value={stats?.totalEmployees || 0} 
                    icon={Users} 
                    trend={12}
                    color="bg-indigo-500"
                  />
                  <StatCard 
                    title="Aniversariantes do Mês" 
                    value={stats?.birthdaysThisMonth || 0} 
                    icon={Calendar} 
                    color="bg-pink-500"
                  />
                  <StatCard 
                    title="Férias Próximas" 
                    value={stats?.upcomingVacations || 0} 
                    icon={Clock} 
                    color="bg-amber-500"
                  />
                  <StatCard 
                    title="Em Experiência" 
                    value={stats?.probationCount || 0} 
                    icon={History} 
                    color="bg-emerald-500"
                  />
                </div>

                {/* Charts & Lists */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="text-lg font-bold">Crescimento do Quadro</h3>
                      <select className="text-sm border-none bg-slate-50 rounded-lg px-2 py-1 focus:ring-0">
                        <option>Últimos 6 meses</option>
                        <option>Este ano</option>
                      </select>
                    </div>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { name: 'Jan', count: 45 },
                          { name: 'Fev', count: 52 },
                          { name: 'Mar', count: 48 },
                          { name: 'Abr', count: 61 },
                          { name: 'Mai', count: 55 },
                          { name: 'Jun', count: 67 },
                        ]}>
                          <defs>
                            <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <Tooltip 
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                          />
                          <Area type="monotone" dataKey="count" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold mb-6">Alertas Inteligentes</h3>
                    <div className="space-y-4">
                      {[
                        { title: 'Fim de Experiência', desc: 'Maria Oliveira (RH) - 5 dias', type: 'warning' },
                        { title: 'Férias Vencendo', desc: 'João Silva (TI) - 15 dias', type: 'info' },
                        { title: 'Exame Periódico', desc: 'Carlos Souza (Vendas) - Hoje', type: 'danger' },
                      ].map((alert, i) => (
                        <div key={i} className="flex gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                          <div className={cn(
                            "w-2 h-auto rounded-full",
                            alert.type === 'warning' ? 'bg-amber-400' : alert.type === 'danger' ? 'bg-rose-400' : 'bg-indigo-400'
                          )} />
                          <div>
                            <p className="text-sm font-bold text-slate-900">{alert.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{alert.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button className="w-full mt-6 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors">
                      Ver todos os alertas
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'employees' && (
              <motion.div 
                key="employees"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Colaboradores</h2>
                  <div className="flex gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50">
                      <Filter className="w-4 h-4" />
                      Filtros
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50">
                      Exportar CSV
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Colaborador</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Departamento</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Cargo</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {employees.map((emp) => (
                        <tr 
                          key={emp.id} 
                          className="hover:bg-slate-50/50 transition-colors cursor-pointer group"
                          onClick={() => openProfile(emp.id)}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                                {emp.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900">{emp.name}</p>
                                <p className="text-xs text-slate-500">{emp.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-slate-600">{emp.department_name}</span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-slate-600">{emp.position}</span>
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge status={emp.status} />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === 'profile' && selectedEmployee && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="space-y-6"
              >
                {/* Profile Header */}
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-10" />
                  
                  <div className="relative flex flex-col md:flex-row gap-8 items-start md:items-center">
                    <div className="w-32 h-32 rounded-3xl bg-white p-1 shadow-xl border border-slate-100">
                      <div className="w-full h-full rounded-2xl bg-indigo-600 flex items-center justify-center text-white text-4xl font-bold">
                        {selectedEmployee.name.charAt(0)}
                      </div>
                    </div>
                    
                    <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                        <h2 className="text-3xl font-bold text-slate-900">{selectedEmployee.name}</h2>
                        <StatusBadge status={selectedEmployee.status} />
                        {!selectedEmployee.phone && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-100 uppercase tracking-wider">
                            Perfil Incompleto
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-6 text-slate-500">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4" />
                          <span className="text-sm">{selectedEmployee.position} • {selectedEmployee.department_name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4" />
                          <span className="text-sm">Admitido em {format(parseISO(selectedEmployee.hire_date), "dd/MM/yyyy")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" />
                          <span className="text-sm font-bold text-indigo-600">Score: {selectedEmployee.profile_score}/100</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-colors">
                        Editar Perfil
                      </button>
                      <button className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50">
                        <MoreVertical className="w-6 h-6 text-slate-400" />
                      </button>
                    </div>
                  </div>

                  {/* Tabs Navigation */}
                  <div className="flex gap-8 mt-10 border-b border-slate-100">
                    {[
                      { id: 'personal', label: 'Dados Pessoais', icon: FileText },
                      { id: 'contract', label: 'Contratação', icon: Briefcase },
                      { id: 'bank', label: 'Dados Bancários', icon: CreditCard },
                      { id: 'skills', label: 'Competências', icon: BrainCircuit },
                      { id: 'timeline', label: 'Linha do Tempo', icon: History },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setProfileTab(tab.id)}
                        className={cn(
                          "flex items-center gap-2 pb-4 text-sm font-medium transition-all relative",
                          profileTab === tab.id ? "text-indigo-600" : "text-slate-500 hover:text-slate-700"
                        )}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                        {profileTab === tab.id && (
                          <motion.div 
                            layoutId="activeTab"
                            className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600"
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tab Content */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm min-h-[400px]">
                      <AnimatePresence mode="wait">
                        {profileTab === 'personal' && (
                          <motion.div 
                            key="personal"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 md:grid-cols-2 gap-8"
                          >
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Nome Completo</label>
                              <p className="text-slate-900 font-medium mt-1">{selectedEmployee.name}</p>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">CPF</label>
                              <p className="text-slate-900 font-medium mt-1">{formatCPF(selectedEmployee.cpf)}</p>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">E-mail Corporativo</label>
                              <p className="text-slate-900 font-medium mt-1">{selectedEmployee.email}</p>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Telefone</label>
                              <p className="text-slate-900 font-medium mt-1">{selectedEmployee.phone || 'Não informado'}</p>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Data de Nascimento</label>
                              <p className="text-slate-900 font-medium mt-1">{format(parseISO(selectedEmployee.birth_date), "dd/MM/yyyy")}</p>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Escolaridade</label>
                              <p className="text-slate-900 font-medium mt-1">{selectedEmployee.education || 'Não informado'}</p>
                            </div>
                          </motion.div>
                        )}

                        {profileTab === 'timeline' && (
                          <motion.div 
                            key="timeline"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-8"
                          >
                            <div className="relative pl-8 space-y-10 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                              {selectedEmployee.timeline?.map((event: any, i: number) => (
                                <div key={event.id} className="relative">
                                  <div className={cn(
                                    "absolute -left-8 top-1 w-6 h-6 rounded-full border-4 border-white shadow-sm z-10",
                                    event.type === 'Admissão' ? 'bg-emerald-500' : 
                                    event.type === 'Promoção' ? 'bg-indigo-500' : 'bg-slate-400'
                                  )} />
                                  <div>
                                    <span className="text-xs font-bold text-slate-400">{format(parseISO(event.event_date), "dd MMM yyyy", { locale: ptBR })}</span>
                                    <h4 className="text-base font-bold text-slate-900 mt-1">{event.title}</h4>
                                    <p className="text-sm text-slate-500 mt-1">{event.description}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}

                        {profileTab === 'skills' && (
                          <motion.div 
                            key="skills"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="space-y-6"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {selectedEmployee.skills?.length > 0 ? (
                                selectedEmployee.skills.map((skill: any, i: number) => (
                                  <div key={i} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                    <div className="flex justify-between items-center mb-2">
                                      <span className="font-bold text-slate-900">{skill.name}</span>
                                      <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">Nível {skill.level}/5</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                                      <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${(skill.level / 5) * 100}%` }}
                                        className="h-full bg-indigo-500"
                                      />
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-slate-500 italic">Nenhuma competência mapeada ainda.</p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                      <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <BrainCircuit className="w-5 h-5 text-indigo-600" />
                        Insights de IA
                      </h3>
                      <div className="space-y-4">
                        {loadingInsights ? (
                          <div className="space-y-3">
                            <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
                            <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
                          </div>
                        ) : (
                          insights.map((insight, i) => (
                            <div key={i} className={cn(
                              "p-4 rounded-2xl border",
                              i % 2 === 0 ? "bg-indigo-50 border-indigo-100" : "bg-emerald-50 border-emerald-100"
                            )}>
                              <p className={cn(
                                "text-sm leading-relaxed italic",
                                i % 2 === 0 ? "text-indigo-900" : "text-emerald-900"
                              )}>
                                "{insight}"
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                      <h3 className="text-lg font-bold mb-4">Documentos Recentes</h3>
                      <div className="space-y-3">
                        {[
                          { name: 'Contrato_Trabalho.pdf', size: '1.2 MB' },
                          { name: 'RG_Frente.jpg', size: '450 KB' },
                          { name: 'Diploma_Graduacao.pdf', size: '2.1 MB' },
                        ].map((doc, i) => (
                          <div key={i} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer group">
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-slate-400 group-hover:text-indigo-600" />
                              <div>
                                <p className="text-sm font-medium text-slate-900">{doc.name}</p>
                                <p className="text-xs text-slate-500">{doc.size}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300" />
                          </div>
                        ))}
                      </div>
                      <button className="w-full mt-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors">
                        Ver todos os documentos
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
