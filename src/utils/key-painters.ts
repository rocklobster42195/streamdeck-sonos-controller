// Every key's way to the deck, with the family's feedback (the kit's FeedbackPainter): what a key
// draws goes through paint(), so a check mark or an error badge stays on top of it.
import { FeedbackPainter } from '@rocklobster42195/streamdeck-kit';
import { ACCENT_COLOR } from './icons';

type Target = { id: string; setImage(image?: string): Promise<void> };

export class KeyPainters {
    private readonly painters = new Map<string, FeedbackPainter>();

    of(action: Target): FeedbackPainter {
        let painter = this.painters.get(action.id);
        if (!painter) {
            painter = new FeedbackPainter((image) => action.setImage(image), { color: ACCENT_COLOR });
            this.painters.set(action.id, painter);
        }
        return painter;
    }

    /** The key as an image target whose pictures go through its painter (for the TitleAnimator). */
    target(action: Target): Target {
        return { id: action.id, setImage: async (image) => this.of(action).draw(image) };
    }

    forget(id: string): void {
        this.painters.get(id)?.dispose();
        this.painters.delete(id);
    }
}
