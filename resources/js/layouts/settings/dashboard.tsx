import {
    ArrowDownRight,
    ArrowUpRight,
    BedDouble,
    CalendarDays,
    ChevronRight,
    CircleCheck,
    Clock3,
    MoreHorizontal,
    Plus,
    Sparkles,
    Users,
} from 'lucide-react';

const metrics = [
    { label: 'Occupancy rate', value: '78%', change: '+12.4%', positive: true, icon: BedDouble, tone: 'emerald' },
    { label: 'Today’s arrivals', value: '24', change: '+4 from yesterday', positive: true, icon: Users, tone: 'blue' },
    { label: 'Revenue this month', value: '₱842,560', change: '+8.2%', positive: true, icon: ArrowUpRight, tone: 'amber' },
    { label: 'Pending check-ins', value: '08', change: '3 arriving soon', positive: false, icon: Clock3, tone: 'violet' },
] as const;

const weeklyRevenue = [
    { day: 'Mon', height: '48%' },
    { day: 'Tue', height: '66%' },
    { day: 'Wed', height: '57%' },
    { day: 'Thu', height: '82%' },
    { day: 'Fri', height: '72%' },
    { day: 'Sat', height: '100%' },
    { day: 'Sun', height: '78%' },
];

const arrivals = [
    { initials: 'AM', name: 'Ava Martinez', detail: 'Deluxe King · Room 204', time: '10:30 AM', color: 'bg-rose-100 text-rose-700' },
    { initials: 'JL', name: 'James Lee', detail: 'Ocean Suite · Room 508', time: '11:15 AM', color: 'bg-sky-100 text-sky-700' },
    { initials: 'SC', name: 'Sofia Chen', detail: 'Garden Twin · Room 116', time: '12:00 PM', color: 'bg-violet-100 text-violet-700' },
];

const activity = [
    {
        title: 'Payment received',
        detail: 'Reservation #BR-2048 · ₱12,500',
        time: '8 min ago',
        icon: CircleCheck,
        color: 'text-emerald-600 bg-emerald-50',
    },
    { title: 'New reservation', detail: 'Daniel Cruz · 2 nights', time: '24 min ago', icon: CalendarDays, color: 'text-blue-600 bg-blue-50' },
    { title: 'Room marked available', detail: 'Room 312 · Deluxe Queen', time: '1 hr ago', icon: BedDouble, color: 'text-violet-600 bg-violet-50' },
];

const toneStyles = {
    emerald: 'bg-emerald-50 text-emerald-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
    violet: 'bg-violet-50 text-violet-700',
};

export default function Dashboard({ name = 'Alex' }: { name?: string }) {
    return (
        <main className="min-h-screen bg-[#f7f8f6] p-4 text-slate-900 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-7">
                <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                            <Sparkles className="size-3.5" />
                            WELCOME BACK
                        </div>
                        <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">Good morning, {name}</h1>
                        <p className="mt-2 text-sm text-slate-500">Here’s what’s happening at your hotel today.</p>
                    </div>
                    <button className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900">
                        <Plus className="size-4" />
                        New reservation
                    </button>
                </header>

                <section aria-label="Hotel performance" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {metrics.map((metric) => {
                        const Icon = metric.icon;
                        const TrendIcon = metric.positive ? ArrowUpRight : ArrowDownRight;
                        return (
                            <article
                                key={metric.label}
                                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03]"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-slate-500">{metric.label}</p>
                                        <p className="mt-3 text-3xl font-semibold tracking-tight">{metric.value}</p>
                                    </div>
                                    <span className={`rounded-xl p-2.5 ${toneStyles[metric.tone]}`}>
                                        <Icon className="size-5" />
                                    </span>
                                </div>
                                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                    {metric.label === 'Pending check-ins' ? (
                                        <Clock3 className="size-3.5 text-violet-600" />
                                    ) : (
                                        <TrendIcon className="size-3.5 text-emerald-600" />
                                    )}
                                    <span>{metric.change}</span>
                                    {metric.label !== 'Pending check-ins' && <span className="text-slate-400">vs last month</span>}
                                </div>
                            </article>
                        );
                    })}
                </section>

                <section className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
                    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold">Revenue overview</h2>
                                <p className="mt-1 text-sm text-slate-500">Your earnings this week</p>
                            </div>
                            <button
                                aria-label="More revenue options"
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            >
                                <MoreHorizontal className="size-5" />
                            </button>
                        </div>
                        <div className="mt-5 flex items-end gap-3">
                            <p className="text-3xl font-semibold tracking-tight">₱186,420</p>
                            <span className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <ArrowUpRight className="size-3.5" />
                                8.2%
                            </span>
                        </div>
                        <div className="mt-7 grid h-48 grid-cols-7 items-end gap-3 border-b border-slate-100 px-1 sm:gap-5">
                            {weeklyRevenue.map((item, index) => (
                                <div key={item.day} className="flex h-full flex-col items-center justify-end gap-2">
                                    <div
                                        aria-label={`${item.day} revenue`}
                                        className={`w-full max-w-10 rounded-t-lg transition-colors ${index === 5 ? 'bg-emerald-700' : 'bg-emerald-100 hover:bg-emerald-200'}`}
                                        style={{ height: item.height }}
                                    />
                                    <span className="pb-2 text-xs text-slate-400">{item.day}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                            <span>Mon, Nov 9</span>
                            <span>Sun, Nov 15</span>
                        </div>
                    </article>

                    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
                        <div className="flex items-start justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">Today’s arrivals</h2>
                                <p className="mt-1 text-sm text-slate-500">Guests checking in today</p>
                            </div>
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">24 guests</span>
                        </div>
                        <div className="mt-5 divide-y divide-slate-100">
                            {arrivals.map((guest) => (
                                <div key={guest.name} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
                                    <span
                                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${guest.color}`}
                                    >
                                        {guest.initials}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold">{guest.name}</p>
                                        <p className="mt-1 truncate text-xs text-slate-500">{guest.detail}</p>
                                    </div>
                                    <span className="shrink-0 text-xs font-medium text-slate-500">{guest.time}</span>
                                </div>
                            ))}
                        </div>
                        <button className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-950">
                            View all arrivals
                            <ChevronRight className="size-4" />
                        </button>
                    </article>
                </section>

                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-6">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold">Recent activity</h2>
                            <p className="mt-1 text-sm text-slate-500">The latest updates from your team</p>
                        </div>
                        <button className="text-sm font-semibold text-emerald-800 hover:text-emerald-950">See all</button>
                    </div>
                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                        {activity.map((item) => {
                            const Icon = item.icon;
                            return (
                                <article key={item.title} className="flex items-start gap-3 rounded-xl bg-slate-50/80 p-4">
                                    <span className={`rounded-lg p-2 ${item.color}`}>
                                        <Icon className="size-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold">{item.title}</p>
                                        <p className="mt-1 truncate text-xs text-slate-500">{item.detail}</p>
                                        <p className="mt-2 text-[11px] text-slate-400">{item.time}</p>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            </div>
        </main>
    );
}
