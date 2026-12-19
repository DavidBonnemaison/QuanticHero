import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeDuelFromUrl } from '../tools/levelCodec';
import type { DuelChallenge } from '../types';
import ShareModal from './ShareModal';

const mockDuel: DuelChallenge = {
  kind: 'campaign',
  levelId: 2,
  challengerName: 'ALPHA',
  challengerTimeMs: 7420,
  challengerJumps: 4,
  ghostTrajectory: 'v1|0,80,700,0,i;7420,900,300,0,r'
};

describe('ShareModal component (Ghost Duels)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when isOpen is false or duel is absent', () => {
    const { container } = render(<ShareModal isOpen={false} onClose={vi.fn()} duel={mockDuel} />);
    expect(container.firstChild).toBeNull();

    const { container: noDuelContainer } = render(<ShareModal isOpen={true} onClose={vi.fn()} />);
    expect(noDuelContainer.firstChild).toBeNull();
  });

  it('renders duel modal with challenger info, #duel= URL, and QR code image', async () => {
    render(<ShareModal isOpen={true} onClose={vi.fn()} duel={mockDuel} />);

    expect(
      screen.getByRole('heading', { level: 2, name: /ghost tennis duel/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Helium \(#2\)/)).toBeInTheDocument();
    expect(screen.getByText(/ALPHA — 07\.42s/)).toBeInTheDocument();

    await waitFor(() => {
      const img = screen.getByTestId('qr-code-image');
      expect(img).toBeInTheDocument();
      expect(img.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
    });

    const input = screen.getByLabelText('Duel URL') as HTMLInputElement;
    expect(input.value).toContain('#duel=');

    const tagInput = screen.getByLabelText(/your tag/i);
    fireEvent.change(tagInput, { target: { value: 'beta_7' } });

    const decoded = decodeDuelFromUrl(input.value);
    expect(decoded?.challengerName).toBe('BETA7');
  });

  it('renders revenge heading when isRevenge is true', () => {
    render(<ShareModal isOpen={true} onClose={vi.fn()} duel={mockDuel} isRevenge={true} />);

    expect(
      screen.getByRole('heading', { level: 2, name: /send revenge link/i })
    ).toBeInTheDocument();
  });

  it('copies duel link to clipboard and displays feedback toast on click', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: writeTextMock
      },
      configurable: true
    });

    render(<ShareModal isOpen={true} onClose={vi.fn()} duel={mockDuel} />);

    const copyBtn = screen.getByRole('button', { name: /copy link/i });
    fireEvent.click(copyBtn);

    expect(writeTextMock).toHaveBeenCalled();
    expect(await screen.findByText(/duel link copied to clipboard/i)).toBeInTheDocument();
  });

  it('triggers onPlay when "Play Challenge" is clicked', () => {
    const onPlayMock = vi.fn();
    render(<ShareModal isOpen={true} onClose={vi.fn()} duel={mockDuel} onPlay={onPlayMock} />);

    const playBtn = screen.getByRole('button', { name: /play challenge/i });
    fireEvent.click(playBtn);
    expect(onPlayMock).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when top close button, bottom close button, backdrop, or Escape is used', () => {
    const onCloseMock = vi.fn();
    render(<ShareModal isOpen={true} onClose={onCloseMock} duel={mockDuel} />);

    fireEvent.click(screen.getByLabelText('Close'));
    expect(onCloseMock).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'CLOSE' }));
    expect(onCloseMock).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByTestId('share-modal-backdrop'));
    expect(onCloseMock).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onCloseMock).toHaveBeenCalledTimes(4);
  });
});
