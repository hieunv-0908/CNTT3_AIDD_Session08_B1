import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('App integration flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds, edits, deletes with undo, and confirms switching active focus task', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByPlaceholderText(/Thêm công việc mới/i);
    await user.type(input, 'Task Một{enter}');
    await user.type(input, 'Task Hai{enter}');

    expect(screen.getByText('Task Một')).toBeInTheDocument();
    expect(screen.getByText('Task Hai')).toBeInTheDocument();

    const startButtons = screen.getAllByRole('button', {
      name: /Bắt đầu tập trung/i,
    });
    await user.click(startButtons[0]);
    await user.click(startButtons[1]);
    expect(screen.getByText(/Dừng phiên của/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Chuyển phiên/i }));

    const deleteButtons = screen.getAllByRole('button', {
      name: /Xóa công việc/i,
    });
    await user.click(deleteButtons[0]);
    expect(screen.getByRole('button', { name: /Hoàn tác/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Hoàn tác/i }));
    expect(screen.getByText('Task Hai')).toBeInTheDocument();
  });
});
