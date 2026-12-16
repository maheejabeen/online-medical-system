import { describe, it, expect, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DataTable } from './tables/DataTable.jsx';
import { Tabs, Pagination, Accordion, ConfirmDialog, StatusBadge, RatingInput, Avatar } from './ui/index.js';
import { DoctorCard } from './cards/DoctorCard.jsx';
import { BarChart } from './charts/Charts.jsx';
import { useForm } from '../hooks/useForm.js';
import { required, email } from '../utils/validation.js';

const rows = Array.from({ length: 12 }, (_, i) => ({ id: `r${i}`, name: `Name ${String.fromCharCode(76 - i)}`, score: i }));
const columns = [{ key: 'name', header: 'Name', sortable: true }, { key: 'score', header: 'Score', sortable: true }];

describe('DataTable', () => {
  it('paginates and sorts rows', async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} rows={rows} pageSize={5} />);
    expect(screen.getAllByRole('row')).toHaveLength(6); // header + 5
    expect(screen.getByText('Showing 1–5 of 12')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Score/ }));
    await user.click(screen.getByRole('button', { name: /Score/ })); // descending
    const firstRow = screen.getAllByRole('row')[1];
    expect(within(firstRow).getByText('11')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(screen.getByText('Showing 6–10 of 12')).toBeInTheDocument();
  });

  it('shows empty, loading and error states', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DataTable columns={columns} rows={[]} emptyTitle="Nothing here" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    rerender(<DataTable columns={columns} rows={[]} loading />);
    expect(screen.getByRole('status', { name: 'Loading table' })).toBeInTheDocument();
    rerender(<DataTable columns={columns} rows={[]} error={{ message: 'Boom' }} onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: /Try again/ }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe('UI components', () => {
  it('Tabs support click and arrow keys', async () => {
    const onChange = vi.fn();
    render(<Tabs tabs={[{ id: 'a', label: 'First' }, { id: 'b', label: 'Second', count: 3 }]} active="a" onChange={onChange} />);
    expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute('aria-selected', 'true');
    screen.getByRole('tab', { name: 'First' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('Pagination disables previous on first page', async () => {
    const onChange = vi.fn();
    render(<Pagination page={1} totalPages={3} total={30} pageSize={10} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('Accordion opens one panel at a time', async () => {
    render(<Accordion items={[{ question: 'Q1', answer: 'A1' }, { question: 'Q2', answer: 'A2' }]} />);
    expect(screen.getByText('A1')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Q2' }));
    expect(screen.queryByText('A1')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Q2' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('ConfirmDialog calls confirm and closes on Escape', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<ConfirmDialog open onClose={onClose} onConfirm={onConfirm} title="Delete it?" confirmLabel="Delete" />);
    expect(screen.getByRole('dialog', { name: 'Delete it?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('StatusBadge shows text, not only colour', () => {
    render(<StatusBadge status="rejected" />);
    expect(screen.getByText('Declined')).toBeInTheDocument();
  });

  it('RatingInput selects a star value', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={0} onChange={onChange} />);
    await userEvent.click(screen.getByRole('radio', { name: '4 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('Avatar falls back to initials when the image is broken', () => {
    const { container } = render(<Avatar name="Dr. Meera Iyer" src="/broken.png" />);
    container.querySelector('img').dispatchEvent(new Event('error'));
    return waitFor(() => expect(screen.getByText('MI')).toBeInTheDocument());
  });

  it('BarChart renders an accessible data table', () => {
    render(<BarChart data={[{ label: 'Mon', value: 2 }, { label: 'Tue', value: 5 }]} title="Visits" />);
    expect(screen.getByRole('img', { name: 'Visits' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Visits' })).toBeInTheDocument();
  });
});

describe('DoctorCard', () => {
  const doctor = { id: 'd9', name: 'Dr. Test Person', specialty: 'ENT', experience: 7, location: { city: 'Pune' }, rating: 4.5, reviewCount: 2, fee: 500, consultationModes: ['video'], nextAvailable: null };
  it('shows key details and toggles favourite', async () => {
    const onToggle = vi.fn();
    render(<MemoryRouter><DoctorCard doctor={doctor} isFavorite={false} onToggleFavorite={onToggle} /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /Dr. Test Person/ })).toBeInTheDocument();
    expect(screen.getByText('7 yrs experience')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book' })).toHaveAttribute('href', '/patient/book?doctor=d9');
    await userEvent.click(screen.getByRole('button', { name: /Save Dr. Test Person/ }));
    expect(onToggle).toHaveBeenCalledWith('d9');
  });
});

describe('useForm hook', () => {
  function DemoForm({ onSubmit }) {
    const form = useForm({ email: '' }, { email: [required('Email'), email()] });
    return (
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <label htmlFor="e">Email</label>
        <input id="e" {...form.field('email')} error={undefined} />
        {form.errors.email && <p>{form.errors.email}</p>}
        <button type="submit" disabled={form.submitting}>Send</button>
      </form>
    );
  }

  it('blocks invalid submit, then submits once', async () => {
    const user = userEvent.setup();
    let release;
    const onSubmit = vi.fn(() => new Promise((r) => { release = r; }));
    render(<DemoForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email'), 'a@b.co');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled(); // no double submit
    release();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send' })).not.toBeDisabled());
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

