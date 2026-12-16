import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { WeeklyDayStat } from '../types/todo';
import { HeaderBar } from './HeaderBar';
import { Sidebar } from './Sidebar';

const emptyStats: WeeklyDayStat[] = [
  '2026-12-09',
  '2026-12-10',
  '2026-12-11',
  '2026-12-12',
  '2026-12-13',
  '2026-12-14',
  '2026-12-15',
].map((dateKey) => ({
  dateKey,
  label: dateKey.slice(8),
  completedCount: 0,
  focusMinutes: 0,
}));

describe('HeaderBar & Sidebar', () => {
  it('renders daily progress summary and smart view counters', async () => {
    const user = userEvent.setup();
    const onSelectView = vi.fn();

    render(
      <>
        <HeaderBar
          dailyProgress={{
            completedToday: 2,
            totalToday: 5,
            percent: 40,
            focusMinutesToday: 50,
          }}
          onOpenBackup={vi.fn()}
        />
        <Sidebar
          activeView="today"
          counts={{ today: 5, overdue: 1, upcoming: 4, all: 9, done: 12 }}
          weeklyStats={emptyStats}
          onSelectView={onSelectView}
          onExportJson={vi.fn()}
          onTriggerImport={vi.fn()}
        />
      </>,
    );

    expect(screen.getByText(/2\/5 việc \(40%\)/)).toBeInTheDocument();
    expect(screen.getByText(/50p tập trung/)).toBeInTheDocument();
    expect(
      screen.getByText(/Hoàn thành việc đầu tiên để bắt đầu chuỗi nhịp độ/),
    ).toBeInTheDocument();

    const overdueButtons = screen.getAllByRole('button', { name: /Quá hạn/ });
    await user.click(overdueButtons[0]);
    expect(onSelectView).toHaveBeenCalledWith('overdue');
  });
});
