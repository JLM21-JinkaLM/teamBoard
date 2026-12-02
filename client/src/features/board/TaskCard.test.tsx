import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { alice, bob, makeTask } from '@/test/fixtures';
import { TaskCardView } from './TaskCard';

describe('TaskCardView', () => {
  it('shows title, priority, labels and assignees', () => {
    render(<TaskCardView task={makeTask({ title: 'Ship v2', priority: 'urgent', labels: ['release'], assignees: [alice, bob] })} />);
    expect(screen.getByText('Ship v2')).toBeInTheDocument();
    expect(screen.getByText('Urgent')).toBeInTheDocument();
    expect(screen.getByText('release')).toBeInTheDocument();
    expect(screen.getByLabelText('Alice Kumar')).toBeInTheDocument();
    expect(screen.getByLabelText('Bob')).toBeInTheDocument();
  });

  it('marks tasks that have a description', () => {
    render(<TaskCardView task={makeTask({ description: 'details' })} />);
    expect(screen.getByLabelText('Has description')).toBeInTheDocument();
  });

  it('calls onOpen when clicked', async () => {
    const onOpen = vi.fn();
    render(<TaskCardView task={makeTask()} onOpen={onOpen} />);
    await userEvent.click(screen.getByText('Write tests'));
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
