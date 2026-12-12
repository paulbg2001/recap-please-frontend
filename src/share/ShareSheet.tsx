// from prototype: #sheet — the way to post when the browser can't share files
import { Display } from '../ui/Display';
import { Sheet } from '../ui/Sheet';
import './ShareSheet.css';

type Props = { imageUrl: string; caption: string; copied: boolean; onClose: () => void };

export function ShareSheet({ imageUrl, caption, copied, onClose }: Props) {
  const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
  return (
    <Sheet label="Post it to your story" onClose={onClose}>
      <div className="share-sheet">
        <Display as="h3">Post it to your <span className="text-green">story</span></Display>
        <div className="pv">
          <img src={imageUrl} alt="Your story image" />
          <ol>
            <li>Save the image</li>
            <li>Open Instagram, then Story</li>
            <li>
              Pick it from your gallery.{' '}
              {copied ? 'The caption is already copied, just paste it.' : <>Caption: <span className="cap">{caption}</span></>}
            </li>
          </ol>
        </div>
        <div className="row-btns">
          <a className="btn" href={imageUrl} download="replay-please.png">Save image</a>
          {mobile && <a className="btn glass" href="instagram://story-camera">Open Instagram</a>}
        </div>
      </div>
    </Sheet>
  );
}
