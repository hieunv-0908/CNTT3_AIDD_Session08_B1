import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Task } from '../types/todo';
import { QuickAddForm } from './QuickAddForm';
import { TaskItem } from './TaskItem';
import { TaskList } from './TaskList';
import { TodayFocusPanel } from './TodayFocusPanel';

const sampleTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  title: 'Chuẩn bị slide',
  note: '',
  priority: 'high',
  dueDate: '2026-12-15',
  isPinnedTop3: false,
  status: 'todo',
  focusMinutesSpent: 0,
  createdAt: '2026-12-15T01:00:00.000Z',
  updatedAt: '2026-12-15T01:00:00.000Z',
  completedAt: null,
  ...overrides,
});

describe('Task UI components', () => {
  it('submits quick add on Enter and resets input', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockReturnValue({ ok: true });
    render(<QuickAddForm activeView="today" todayKey="2026-12-15" onAdd={onAdd} />);

    const input = screen.getByPlaceholderText(/Thêm công việc mới/i);
    await user.type(input, 'Gửi báo cáo{enter}');

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Gửi báo cáo' }),
    );
    expect(input).toHaveValue('');
  });

  it('rejects blank inline title edit and restores original title on Enter', async () => {
    const user = userEvent.setup();
    const onInlineRename = vi
      .fn()
      .mockReturnValue({ ok: false, error: 'Tiêu đề không được để trống' });
    render(
      <TaskItem
        task={sampleTask()}
        todayKey="2026-12-15"
        isTimerActiveOnTask={false}
        onToggleStatus={vi.fn()}
        onInlineRename={onInlineRename}
        onOpenEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
        onStartFocus={vi.fn()}
      />,
    );

    await user.dblClick(screen.getByText('Chuẩn bị slide'));
    const editBox = screen.getByDisplayValue('Chuẩn bị slide');
    await user.clear(editBox);
    await user.type(editBox, '   {enter}');

    expect(onInlineRename).toHaveBeenCalledWith('t1', '   ');
    expect(screen.getByText(/Tiêu đề không được để trống/)).toBeInTheDocument();
  });

  it('shows dedicated empty message in today TaskList when tasks exist in Top 3', () => {
    render(
      <>
        <TodayFocusPanel
          pinnedTasks={[sampleTask({ isPinnedTop3: true })]}
          todayKey="2026-12-15"
          activeTimerTaskId={null}
          top3Notice={null}
          onToggleStatus={vi.fn()}
          onInlineRename={vi.fn()}
          onOpenEdit={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onStartFocus={vi.fn()}
        />
        <TaskList
          tasks={[]}
          activeView="today"
          todayKey="2026-12-15"
          hasPinnedTodayTasks={true}
          searchQuery=""
          onSearchChange={vi.fn()}
          includeDoneInToday={false}
          onToggleIncludeDone={vi.fn()}
          onClearDone={vi.fn()}
          activeTimerTaskId={null}
          onToggleStatus={vi.fn()}
          onInlineRename={vi.fn()}
          onOpenEdit={vi.fn()}
          onDelete={vi.fn()}
          onTogglePin={vi.fn()}
          onStartFocus={vi.fn()}
        />
      </>,
    );

    expect(
      screen.getByText(/Tất cả việc hôm nay đã được đưa vào vùng Tập trung ở trên/),
    ).toBeInTheDocument();
  });
});
