import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SetCheckbox from '../components/SetCheckbox';
import { TIME_OPTIONS } from '../utils/dates';

describe('SetCheckbox', () => {
  const defaultProps = {
    setIdx: 0,
    checked: false,
    setTime: '08:00',
    editMode: false,
    onToggle: vi.fn(),
    onTimeChange: vi.fn(),
  };

  it('renders the set label', () => {
    render(<SetCheckbox {...defaultProps} />);
    expect(screen.getByText(/Set 1/)).toBeInTheDocument();
  });

  it('shows checked state', () => {
    render(<SetCheckbox {...defaultProps} checked={true} />);
    const el = screen.getByRole('checkbox');
    expect(el).toHaveClass('checked');
    expect(screen.getByText('✅')).toBeInTheDocument();
  });

  it('shows unchecked state', () => {
    render(<SetCheckbox {...defaultProps} checked={false} />);
    const el = screen.getByRole('checkbox');
    expect(el).not.toHaveClass('checked');
    expect(screen.getByText('⬜')).toBeInTheDocument();
  });

  it('calls onToggle when clicked (not edit mode)', () => {
    const onToggle = vi.fn();
    render(<SetCheckbox {...defaultProps} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onToggle).toHaveBeenCalledWith(0);
  });

  it('does not call onToggle in edit mode', () => {
    const onToggle = vi.fn();
    render(<SetCheckbox {...defaultProps} editMode={true} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('shows time selector in edit mode', () => {
    render(<SetCheckbox {...defaultProps} editMode={true} />);
    const select = document.querySelector('.set-time-toggle');
    expect(select).toBeInTheDocument();
  });

  it('does not show time selector outside edit mode', () => {
    render(<SetCheckbox {...defaultProps} editMode={false} />);
    const select = document.querySelector('.set-time-toggle');
    expect(select).not.toBeInTheDocument();
  });

  it('displays the correct set number', () => {
    render(<SetCheckbox {...defaultProps} setIdx={2} />);
    expect(screen.getByText(/Set 3/)).toBeInTheDocument();
  });

  it('calls onToggle on Enter key', () => {
    const onToggle = vi.fn();
    render(<SetCheckbox {...defaultProps} onToggle={onToggle} />);
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: 'Enter' });
    expect(onToggle).toHaveBeenCalledWith(0);
  });

  it('calls onToggle on Space key', () => {
    const onToggle = vi.fn();
    render(<SetCheckbox {...defaultProps} onToggle={onToggle} />);
    fireEvent.keyDown(screen.getByRole('checkbox'), { key: ' ' });
    expect(onToggle).toHaveBeenCalledWith(0);
  });
});
