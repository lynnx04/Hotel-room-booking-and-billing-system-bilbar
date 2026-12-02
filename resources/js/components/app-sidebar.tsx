import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem } from '@/types';
import { Link } from '@inertiajs/react';
import { BedDouble, Building2, CalendarDays, DoorOpen, Users, Wallet } from 'lucide-react';
import AppLogo from './app-logo';

const mainNavItems: NavItem[] = [
    {
        title: 'Hotel overview',
        url: '/dashboard',
        icon: Building2,
    },
    {
        title: 'Guests',
        url: '/guests',
        icon: Users,
    },
    {
        title: 'Reservations',
        url: '/reservations',
        icon: CalendarDays,
    },
    {
        title: 'Rooms',
        url: '/rooms',
        icon: DoorOpen,
    },
    {
        title: 'Room types',
        url: '/room-types',
        icon: BedDouble,
    },
    {
        title: 'Billing receipts',
        url: '/billing-receipts',
        icon: Wallet,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
