import { CalendarRange, Dumbbell, LayoutDashboard, type LucideIcon } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  hasActiveSession: boolean;
  onChange: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'log', label: 'Workout Log', icon: Dumbbell },
  { id: 'planner', label: 'Planner', icon: CalendarRange },
];

export function BottomNav({ activeTab, hasActiveSession, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="bottom-nav-inner">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`bottom-tab ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(tab.id)}
            >
              <span className="bottom-tab-icon">
                <Icon size={20} strokeWidth={2.1} aria-hidden="true" />
                {tab.id === 'log' && hasActiveSession && (
                  <span className="nav-live-dot" aria-hidden="true" />
                )}
              </span>
              <span className="bottom-tab-label">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
